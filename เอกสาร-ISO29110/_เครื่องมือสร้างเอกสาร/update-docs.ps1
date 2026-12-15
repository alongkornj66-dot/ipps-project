# Rebuilds every ISO/IEC 29110 document (Word + PDF) and the combined PDF from:
#   ..\ข้อมูลสำหรับอัปเดต\ข้อมูลโครงการ.txt and บันทึกการเปลี่ยนแปลง.csv (edited by people),
#   the Git history of ipps-website and ipps-project, and ..\05_หลักฐานการทดสอบ\uat-results.json.
# Runs from the double-click file อัปเดตเอกสาร.cmd and, hidden, from ipps-website's post-commit hook.
# Saved as UTF-8 with BOM: Windows PowerShell 5.1 needs the BOM to read the Thai names below.
param([switch]$Quiet)
$ErrorActionPreference = 'Stop'
$T = $PSScriptRoot
$D = Split-Path $T -Parent
$work = Join-Path $T '_work'
$log = Join-Path $T 'update.log'
$lock = Join-Path $T '_work.lock'
$again = Join-Path $T '_again'
$merged = 'รวมเอกสาร_ISO29110_v1.0.pdf'

function Write-Log($m) {
  "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')  $m" | Add-Content -Encoding utf8 $log
  if (-not $Quiet) { Write-Host $m }
}

# One run at a time. A commit made during a run asks for one more run when it ends.
if ((Test-Path $lock) -and ((Get-Date) - (Get-Item $lock).LastWriteTime).TotalMinutes -lt 15) {
  New-Item -ItemType File -Force $again | Out-Null
  if (-not $Quiet) { Write-Host 'กำลังอัปเดตอยู่แล้ว จะอัปเดตซ้ำให้อีกรอบเมื่อรอบนี้เสร็จ' }
  exit 0
}
New-Item -ItemType File -Force $lock | Out-Null

try {
  do {
    Remove-Item -Force -ErrorAction SilentlyContinue $again
    Write-Log 'เริ่มอัปเดตเอกสาร'
    if (Test-Path $work) { Remove-Item -Recurse -Force $work }
    New-Item -ItemType Directory -Force "$work\docx", "$work\psk", "$work\pdf" | Out-Null

    # 1. Word files: TH Sarabun New for the files people open, TH SarabunPSK for the PDF pass
    #    (TH Sarabun New is not installed on this PC, so Word would swap in another font when making the PDF).
    Push-Location $T
    try {
      Remove-Item Env:DOCFONT -ErrorAction SilentlyContinue
      node build-iso.js "$work\docx" | Out-Null
      if ($LASTEXITCODE) { throw 'สร้างไฟล์ Word ไม่สำเร็จ (build-iso.js)' }
      $env:DOCFONT = 'TH SarabunPSK'
      node build-iso.js "$work\psk" | Out-Null
      if ($LASTEXITCODE) { throw 'สร้างไฟล์ Word สำหรับ PDF ไม่สำเร็จ' }
    } finally { Remove-Item Env:DOCFONT -ErrorAction SilentlyContinue; Pop-Location }

    # 2. PDF through Word, one Word session for all six
    $w = New-Object -ComObject Word.Application
    $w.Visible = $false; $w.DisplayAlerts = 0
    try {
      foreach ($f in Get-ChildItem "$work\psk\*.docx") {
        $doc = $w.Documents.Open($f.FullName, $false, $true)
        $doc.Repaginate(); $doc.Fields.Update() | Out-Null
        $doc.ExportAsFixedFormat("$work\pdf\$($f.BaseName).pdf", 17, $false, 0, 0, 0, 0, 0, $true, $true, 1)
        $doc.Close($false)
      }
    } finally { $w.Quit(); [void][Runtime.InteropServices.Marshal]::ReleaseComObject($w) }

    # 3. One combined PDF with bookmarks
    $pages = python (Join-Path $T 'merge.py') "$work\pdf" "$work\$merged"
    if ($LASTEXITCODE) { throw 'รวม PDF ไม่สำเร็จ (merge.py)' }

    # 4. Put the new files in place. A file open in Word or a PDF viewer cannot be replaced: say which.
    $locked = @()
    foreach ($f in @(Get-ChildItem "$work\docx\*.docx") + @(Get-ChildItem "$work\pdf\*.pdf") + @(Get-Item "$work\$merged")) {
      try { Copy-Item $f.FullName (Join-Path $D $f.Name) -Force } catch { $locked += $f.Name }
    }

    # 5. Dated backup zip of the documents (one per day, replaced on later runs that day)
    $bk = Join-Path (Split-Path $D -Parent) 'สำรองเอกสาร'
    New-Item -ItemType Directory -Force $bk | Out-Null
    $items = Get-ChildItem $D | Where-Object { $_.Name -ne '_เครื่องมือสร้างเอกสาร' }
    Compress-Archive -Path $items.FullName -DestinationPath (Join-Path $bk "ISO29110_v1.0_$(Get-Date -Format yyyyMMdd).zip") -Force

    if ($locked.Count) { Write-Log "อัปเดตแล้ว ($pages หน้า) แต่แทนที่ไฟล์เหล่านี้ไม่ได้เพราะเปิดค้างอยู่: $($locked -join ', ') ปิดไฟล์แล้วสั่งอัปเดตใหม่" }
    else { Write-Log "อัปเดตเสร็จ: เอกสาร 6 ฉบับ + $merged ($pages หน้า)" }
  } while (Test-Path $again)
} catch {
  Write-Log "อัปเดตไม่สำเร็จ: $($_.Exception.Message)"
  exit 1
} finally {
  Remove-Item -Force -ErrorAction SilentlyContinue $lock
}
