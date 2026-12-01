param([Parameter(Mandatory=$true)][string]$Dir)
Add-Type -AssemblyName System.Drawing
foreach ($png in (Get-ChildItem $Dir -Filter 'page-*.png' | Sort-Object Name)) {
  $bmp = [System.Drawing.Bitmap]::new($png.FullName)
  $bands = @()
  for ($y=0; $y -lt $bmp.Height; $y+=5) {
    $blue=0
    for ($x=0; $x -lt $bmp.Width; $x+=8) {
      $c=$bmp.GetPixel($x,$y)
      if ([int]$c.B -gt [int]$c.R + 25 -and [int]$c.B -gt [int]$c.G + 10) { $blue++ }
    }
    if ($blue -gt 120) { $bands += [math]::Round($y/5.67,1) }
  }
  Write-Output ($png.Name + ' full-width blue band mm: ' + ($bands -join ','))
  $bmp.Dispose()
}
