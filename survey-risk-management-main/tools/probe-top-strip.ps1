param([Parameter(Mandatory=$true)][string]$ImagePath,[int]$Y=5)
Add-Type -AssemblyName System.Drawing
$bmp=[System.Drawing.Bitmap]::new((Resolve-Path $ImagePath).Path)
$segments=@();$start=-1
for($x=0;$x -lt $bmp.Width;$x++){
  $c=$bmp.GetPixel($x,$Y)
  $painted = -not ($c.R -gt 250 -and $c.G -gt 250 -and $c.B -gt 250)
  if($painted -and $start -lt 0){$start=$x}
  if((-not $painted) -and $start -ge 0){$segments+= "$($start)-$($x-1)";$start=-1}
}
if($start -ge 0){$segments+= "$($start)-$($bmp.Width-1)"}
Write-Output ("Y=$Y painted x segments: "+($segments -join ', '))
$bmp.Dispose()
