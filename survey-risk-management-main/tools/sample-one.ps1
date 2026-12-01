param([Parameter(Mandatory=$true)][string]$ImagePath,[int]$X=1105,[int]$Y=1630)
Add-Type -AssemblyName System.Drawing
$bmp=[System.Drawing.Bitmap]::new((Resolve-Path $ImagePath).Path)
$c=$bmp.GetPixel($X,$Y)
Write-Output ("x=$X y=$Y R=$($c.R) G=$($c.G) B=$($c.B)")
$bmp.Dispose()
