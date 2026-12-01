param([Parameter(Mandatory=$true)][string]$ImagePath, [int]$Y=5)
Add-Type -AssemblyName System.Drawing
$bmp=[System.Drawing.Bitmap]::new((Resolve-Path $ImagePath).Path)
$last='';$start=0
for($x=0;$x -lt $bmp.Width;$x++){
  $c=$bmp.GetPixel($x,$Y)
  $name='white'
  if($c.R -gt 200 -and $c.G -lt 80 -and $c.B -lt 80){$name='RED'}
  elseif($c.G -gt 200 -and $c.R -lt 80 -and $c.B -lt 80){$name='GREEN'}
  elseif($c.B -gt 200 -and $c.R -lt 80 -and $c.G -lt 80){$name='BLUE'}
  elseif($c.R -gt 200 -and $c.G -gt 200 -and $c.B -lt 80){$name='YELLOW'}
  elseif($c.R -gt 200 -and $c.B -gt 200 -and $c.G -lt 80){$name='MAGENTA'}
  if($name -ne $last){
    if($last -ne '' -and $last -ne 'white'){Write-Output ("{0} x={1}-{2} mm={3:N1}-{4:N1}" -f $last,$start,($x-1),($start/5.67),(($x-1)/5.67))}
    $last=$name;$start=$x
  }
}
if($last -ne 'white'){Write-Output ("{0} x={1}-{2} mm={3:N1}-{4:N1}" -f $last,$start,($bmp.Width-1),($start/5.67),(($bmp.Width-1)/5.67))}
$bmp.Dispose()
