param([Parameter(Mandatory=$true)][string]$ImagePath, [int]$MaxY = 1200)
Add-Type -AssemblyName System.Drawing
$bmp = [System.Drawing.Bitmap]::new((Resolve-Path $ImagePath).Path)
$w = $bmp.Width
$limit = [Math]::Min($MaxY, $bmp.Height)
Write-Output ('IMAGE {0}x{1}' -f $bmp.Width, $bmp.Height)
for ($y = 0; $y -lt $limit; $y += 10) {
  $dark = 0; $nonwhite = 0; $blue = 0
  for ($x = 0; $x -lt $w; $x += 4) {
    $c = $bmp.GetPixel($x, $y)
    $brightness = ([int]$c.R + [int]$c.G + [int]$c.B) / 3
    if ($brightness -lt 110) { $dark++ }
    if ($brightness -lt 245) { $nonwhite++ }
    if ([int]$c.B -gt [int]$c.R + 25 -and [int]$c.B -gt [int]$c.G + 10) { $blue++ }
  }
  if ($dark -gt 8 -or $blue -gt 8 -or $nonwhite -gt 150) {
    Write-Output ('Y {0,4} dark={1,4} blue={2,4} nonwhite={3,4}' -f $y, $dark, $blue, $nonwhite)
  }
}
$bmp.Dispose()
