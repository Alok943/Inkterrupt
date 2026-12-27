$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Speech
$voice=New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
  $voice.Rate=-1
  foreach($file in Get-ChildItem content/class10 -Recurse -File -Filter '*.json'){
    $lesson=Get-Content -LiteralPath $file.FullName -Raw -Encoding UTF8 | ConvertFrom-Json
    if($lesson.id -notin @('S10-OPT-01','M10-POL-01')){continue}
    $dir=New-Item -ItemType Directory -Force -Path "apps/web/public/class10/$($lesson.id)"
    $i=0
    foreach($step in $lesson.steps){
      $voice.SetOutputToWaveFile((Join-Path $dir.FullName "$i.wav"))
      $voice.Speak($step.speech.en)
      $voice.SetOutputToNull()
      $i++
    }
  }
} finally {$voice.Dispose()}
