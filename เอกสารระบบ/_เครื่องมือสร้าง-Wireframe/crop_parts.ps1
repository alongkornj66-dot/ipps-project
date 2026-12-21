# usage: crop.ps1 <in.png> <pieces> <outPrefix>   -> writes <outPrefix>-1.png ... and prints "file w h cutRow"
# Cuts a tall picture into equal-ish parts at the quietest row near each target (fewest pixels unlike the row's main colour),
# so a cut never runs through text.
param([string]$In, [int]$N, [string]$Out)
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing @'
using System; using System.Drawing; using System.Drawing.Imaging; using System.Runtime.InteropServices; using System.Collections.Generic;
public static class Cut {
  public static int[] Busy(Bitmap b) {
    var r = new Rectangle(0, 0, b.Width, b.Height);
    var d = b.LockBits(r, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
    int stride = d.Stride; var buf = new byte[stride * b.Height]; Marshal.Copy(d.Scan0, buf, 0, buf.Length); b.UnlockBits(d);
    var score = new int[b.Height];
    for (int y = 0; y < b.Height; y++) {
      var cnt = new Dictionary<int, int>(); int o = y * stride;
      for (int x = 0; x < b.Width; x++) { int c = BitConverter.ToInt32(buf, o + x * 4) & 0xF0F0F0; int v; cnt.TryGetValue(c, out v); cnt[c] = v + 1; }
      int best = 0; foreach (var kv in cnt) if (kv.Value > best) best = kv.Value;
      score[y] = b.Width - best;
    }
    return score;
  }
}
'@
$bmp = [System.Drawing.Bitmap]::FromFile($In)
$W = $bmp.Width; $H = $bmp.Height
$cuts = @(0)
if ($N -gt 1) {
  $s = [Cut]::Busy($bmp)
  for ($k = 1; $k -lt $N; $k++) {
    $t = [int]($H * $k / $N); $win = [int]($H * 0.12)
    $best = $t; $bestScore = [int]::MaxValue
    for ($y = [Math]::Max(3, $t - $win); $y -le [Math]::Min($H - 4, $t + $win); $y++) {
      $sc = $s[$y - 3] + $s[$y - 2] + $s[$y - 1] + $s[$y] + $s[$y + 1] + $s[$y + 2] + $s[$y + 3]
      $sc = $sc * 1000 + [Math]::Abs($y - $t)
      if ($sc -lt $bestScore) { $bestScore = $sc; $best = $y }
    }
    $cuts += $best
  }
}
$cuts += $H
for ($i = 0; $i -lt $N; $i++) {
  $y0 = $cuts[$i]; $h = $cuts[$i + 1] - $y0
  $part = $bmp.Clone((New-Object System.Drawing.Rectangle 0, $y0, $W, $h), $bmp.PixelFormat)
  $f = "$Out-$($i + 1).png"
  $part.Save($f, [System.Drawing.Imaging.ImageFormat]::Png); $part.Dispose()
  "$f`t$W`t$h`t$y0"
}
$bmp.Dispose()
