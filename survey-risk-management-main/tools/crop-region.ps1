param([Parameter(Mandatory=$true)][string]$ImagePath,[string]$OutPath,[int]$X=0,[int]$Y=0,[int]$W=200,[int]$H=200,[int]$Scale=4)
Add-Type -AssemblyName System.Drawing
$bmp=[System.Drawing.Bitmap]::new((Resolve-Path $ImagePath).Path)
$rect=New-Object System.Drawing.Rectangle($X,$Y,[Math]::Min($W,$bmp.Width-$X),[Math]::Min($H,$bmp.Height-$Y))
$crop=$bmp.Clone($rect,$bmp.PixelFormat)
$scaled=[System.Drawing.Bitmap]::new($crop.Width*$Scale,$crop.Height*$Scale)
$g=[System.Drawing.Graphics]::FromImage($scaled)
$g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
$g.DrawImage($crop,0,0,$scaled.Width,$scaled.Height)
if(-not $OutPath){$OutPath=Join-Path (Split-Path (Resolve-Path $ImagePath).Path) 'crop.png'}
$scaled.Save($OutPath,[System.Drawing.Imaging.ImageFormat]::Png)
Write-Output $OutPath
$bmp.Dispose();$crop.Dispose();$g.Dispose();$scaled.Dispose()
