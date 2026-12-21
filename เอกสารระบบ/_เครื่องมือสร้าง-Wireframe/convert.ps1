param([string]$In, [string]$Pdf, [string]$OutDocx)
$ErrorActionPreference = 'Stop'
$w = New-Object -ComObject Word.Application
$w.Visible = $false
$w.DisplayAlerts = 0
try {
  $doc = $w.Documents.Open($In, $false, $false, $false)
  $doc.Repaginate()
  foreach ($t in $doc.TablesOfContents) { $t.Update() }
  $doc.Fields.Update() | Out-Null
  $doc.Repaginate()
  foreach ($t in $doc.TablesOfContents) { $t.UpdatePageNumbers() }
  $doc.Fields.Update() | Out-Null
  "pages: " + $doc.ComputeStatistics(2)
  if ($OutDocx) { $doc.SaveAs2($OutDocx, 16) }
  if ($Pdf) { $doc.ExportAsFixedFormat($Pdf, 17, $false, 0, 0, 0, 0, 0, $true, $true, 1) }
  $doc.Close($false)
} finally { $w.Quit() }
