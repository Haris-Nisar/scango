Add-Type -AssemblyName System.Drawing
$srcPath = 'c:\FYP\Haris_FYP\scango\assets\app-icon.jpeg'
$src = [System.Drawing.Image]::FromFile($srcPath)
$densities = @{
    'mipmap-mdpi' = 48
    'mipmap-hdpi' = 72
    'mipmap-xhdpi' = 96
    'mipmap-xxhdpi' = 144
    'mipmap-xxxhdpi' = 192
}
foreach ($d in $densities.Keys) {
    $size = $densities[$d]
    $destDir = "c:\FYP\Haris_FYP\scango\frontend\android\app\src\main\res\$d"
    if (-not (Test-Path $destDir)) { New-Item -ItemType Directory -Path $destDir -Force | Out-Null }
    $bmp = New-Object System.Drawing.Bitmap $size, $size
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.DrawImage($src, 0, 0, $size, $size)
    $g.Dispose()
    $destPath = Join-Path $destDir 'ic_launcher.png'
    $bmp.Save($destPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Output "Generated $destPath with size $size"
}
$src.Dispose()
