param([Parameter(Mandatory=$true)][string]$Destination)
$ErrorActionPreference='Stop'
$taskVoice=New-Object -ComObject SAPI.SpVoice
$taskSpanish=$taskVoice.GetVoices() | Where-Object { $_.GetDescription() -match 'Sabina|Spanish|Helena' } | Select-Object -First 1
if (-not $taskSpanish) { throw 'La prueba requiere una voz SAPI de español instalada en Windows.' }
$taskVoice.Voice=$taskSpanish
$taskStream=New-Object -ComObject SAPI.SpFileStream
$taskStream.Open([IO.Path]::GetFullPath($Destination),3,$false)
try { $taskVoice.AudioOutputStream=$taskStream;[void]$taskVoice.Speak('Bienvenidos a Tomixel. Hoy vamos a explicar una función y su gráfica.') }
finally { $taskStream.Close() }
