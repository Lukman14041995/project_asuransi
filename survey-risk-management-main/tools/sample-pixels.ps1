param([Parameter(Mandatory=$true)][string]$ImagePath)
Add-Type -AssemblyName System.Drawing
$bmp=[System.Drawing.Bitmap]::new((Resolve-Path $ImagePath).Path)
foreach($xx in @(100,595,1100)){foreach($yy in @(5,50,100,200)){$c=$bmp.GetPixel($xx,$yy); Write-Output ("x=$xx y=$yy R=$($c.R) G=$($c.G) B=$($c.B)")}}
$bmp.Dispose()
