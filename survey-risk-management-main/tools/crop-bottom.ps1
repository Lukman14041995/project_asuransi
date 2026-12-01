param([Parameter(Mandatory=$true)][string]$ImagePath,[string]$OutPath)
Add-Type -AssemblyName System.Drawing
$bmp=[System.Drawing.Bitmap]::new((Resolve-Path $ImagePath).Path)
$y0=[int]($bmp.Height*0.65)
$h=$bmp.Height-$y0
$rect=New-Object System.Drawing.Rectangle(0,$y0,$bmp.Width,$h)
$crop=$bmp.Clone($rect,$bmp.PixelFormat)
if(-not $OutPath){$OutPath=Join-Path (Split-Path (Resolve-Path $ImagePath).Path) 'source-bottom.png'}
$crop.Save($OutPath,[System.Drawing.Imaging.ImageFormat]::Png)
Write-Output $OutPath
$bmp.Dispose();$crop.Dispose()
