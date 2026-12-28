# Cria o HubDeEstudos.exe com o compilador que já vem no Windows.
$ErrorActionPreference = 'Stop'
$raiz = Split-Path $PSScriptRoot
$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
& $csc /nologo /target:winexe /codepage:65001 /optimize+ /reference:System.Windows.Forms.dll `
  "/win32icon:$raiz\web\icone.ico" "/out:$raiz\HubDeEstudos.exe" "$PSScriptRoot\HubDeEstudos.cs"
if ($LASTEXITCODE) { throw 'Não foi possível criar o programa.' }
