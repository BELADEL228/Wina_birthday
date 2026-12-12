$ErrorActionPreference = 'Stop'
$destDir = Join-Path $PSScriptRoot '..\public\media\references'
New-Item -ItemType Directory -Force -Path $destDir | Out-Null

$files = @(
  @{
    Url = 'https://commons.wikimedia.org/wiki/Special:FilePath/Carolina_Ram%C3%ADrez_y_Mabel_Moreno_2019.png?width=1000'
    Out = 'la-reina-del-flow-carolina-ramirez.png'
  },
  @{
    Url = 'https://commons.wikimedia.org/wiki/Special:FilePath/Carlos_Torres_foto_Revuelta.jpg?width=1000'
    Out = 'la-reina-del-flow-carlos-torres.jpg'
  },
  @{
    Url = 'https://commons.wikimedia.org/wiki/Special:FilePath/Vivian_Dsena_in_2016.jpg?width=1000'
    Out = 'sirf-tum-vivian-dsena.jpg'
  },
  @{
    Url = 'https://commons.wikimedia.org/wiki/Special:FilePath/Eisha-Singh-grace-Zee-Cinema-Awards-2023.jpg?width=1000'
    Out = 'sirf-tum-eisha-singh.jpg'
  },
  @{
    Url = 'https://commons.wikimedia.org/wiki/Special:FilePath/Richard-dean-anderson-c1985.jpg?width=1000'
    Out = 'macgyver-richard-dean-anderson.jpg'
  },
  @{
    Url = 'https://commons.wikimedia.org/wiki/Special:FilePath/Lucas_Till_(19752863192).jpg?width=1000'
    Out = 'macgyver-lucas-till.jpg'
  },
  @{
    Url = 'https://commons.wikimedia.org/wiki/Special:FilePath/Alloco,_atti%C3%A9k%C3%A9,_sauce.jpg?width=1000'
    Out = 'wina-alloco.jpg'
  }
)

$headers = @{ 'User-Agent' = 'WinaBeyondWordsMuseum/1.0 (personal non-commercial tribute)' }

foreach ($item in $files) {
  $target = Join-Path $destDir $item.Out
  Write-Host "Téléchargement de $($item.Out)..."
  Invoke-WebRequest -Uri $item.Url -OutFile $target -Headers $headers
}

Write-Host "Terminé : $($files.Count) images vérifiées enregistrées dans public/media/references/."
