param([Parameter(Mandatory=$true)][string]$ImagePath,[string]$OutPath,[int]$X=1080,[int]$Y=1610,[int]$W=120,[int]$H=60,[int]$Scale=10,[int]$Threshold=245)
Add-Type -AssemblyName System.Drawing
$bmp=[System.Drawing.Bitmap]::new((Resolve-Path $ImagePath).Path)
$w=[Math]::Min($W,$bmp.Width-$X);$h=[Math]::Min($H,$bmp.Height-$Y)
$scaled=[System.Drawing.Bitmap]::new($w*$Scale,$h*$Scale)
$g=[System.Drawing.Graphics]::FromImage($scaled)
$g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
for($yy=0;$yy -lt $h;$yy++){
  for($xx=0;$xx -lt $w;$xx++){
    $c=$bmp.GetPixel($X+$xx,$Y+$yy)
    $br=([int]$c.R+[int]$c.G+[int]$c.B)/3
    $color=if($br -lt $Threshold){[System.Drawing.Color]::Black}else{[System.Drawing.Color]::White}
    for($sy=0;$sy -lt $Scale;$sy++){for($sx=0;$sx -lt $Scale;$sx++){$scaled.SetPixel($xx*$Scale+$sx,$yy*$Scale+$sy,$color)}}
  }
}
if(-not $OutPath){$OutPath=Join-Path (Split-Path (Resolve-Path $ImagePath).Path) 'footer-threshold.png'}
$scaled.Save($OutPath,[System.Drawing.Imaging.ImageFormat]::Png)
Write-Output $OutPath
$bmp.Dispose();$g.Dispose();$scaled.Dispose()
