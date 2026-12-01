param([Parameter(Mandatory=$true)][string]$Dir)
Add-Type -AssemblyName System.Drawing
foreach ($png in (Get-ChildItem $Dir -Filter 'page-*.png' | Sort-Object Name)) {
  $bmp = [System.Drawing.Bitmap]::new($png.FullName)
  $rows = @()
  for ($y=0; $y -lt $bmp.Height; $y+=5) {
    $dark=0
    for ($x=0; $x -lt $bmp.Width; $x+=8) {
      $c=$bmp.GetPixel($x,$y)
      if (([int]$c.R+[int]$c.G+[int]$c.B)/3 -lt 110) { $dark++ }
    }
    $rows += [pscustomobject]@{ Mm=[math]::Round($y/5.67,1); Dark=$dark }
  }
  $top = $rows | Sort-Object Dark -Descending | Select-Object -First 8
  Write-Output ($png.Name + ': ' + (($top | ForEach-Object { "$($_.Mm)mm=$($_.Dark)" }) -join ' '))
  $bmp.Dispose()
}
