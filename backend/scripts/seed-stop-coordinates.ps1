<#
.SYNOPSIS
Pins campus coordinates onto every AAUA route stop in Firebase Realtime Database.

The admin route editor can re-pin stops later. These values are deliberately
approximate campus pins (the town/main-gate end running north-east to Senate),
but they are real lat/lng values so the live maps can draw a route and focus
on the student's destination.

Usage:
  $env:FIREBASE_ADMIN_EMAIL="admin@aaua.edu.ng"
  $env:FIREBASE_ADMIN_PASSWORD="..."
  .\seed-stop-coordinates.ps1
#>
param(
  [string]$ApiKey = 'AIzaSyBCze8bGOuHeHhQih5jaSGX9unLjJoWg44',
  [string]$DatabaseUrl = 'https://campus-shuttles-aaua-default-rtdb.europe-west1.firebasedatabase.app',
  [string]$Email = $env:FIREBASE_ADMIN_EMAIL,
  [string]$Password = $env:FIREBASE_ADMIN_PASSWORD
)

$ErrorActionPreference = 'Stop'
if (-not $Email -or -not $Password) {
  throw 'Set FIREBASE_ADMIN_EMAIL and FIREBASE_ADMIN_PASSWORD before running.'
}

$signInBody = @{ email = $Email; password = $Password; returnSecureToken = $true } | ConvertTo-Json
$auth = Invoke-RestMethod -Uri "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=$ApiKey" -Method Post -Body $signInBody -ContentType application/json -TimeoutSec 30
$token = [uri]::EscapeDataString($auth.idToken)

# Main Gate (7.4697, 5.7360) -> Senate Gate, following the campus spine.
$spine = @()
for ($i = 0; $i -lt 23; $i++) {
  $lat = 7.46970 + ($i * 0.000335) + ([math]::Sin($i / 3) * 0.00004)
  $lng = 5.73600 + ($i * 0.000260) + ([math]::Sin($i / 4) * 0.00003)
  $spine += @{ lat = [math]::Round($lat, 6); lng = [math]::Round($lng, 6) }
}

$byIndex = @{
  'Shuttle Stand' = 0
  'Main Gate' = 0
  'Student Affairs / Heritage Building' = 2
  'Pioneer Hostel' = 2
  'Law' = 3
  'Zenith Hostel' = 4
  'SUB / SUB Gate' = 4
  'AEB Lab / Postgraduate School / ETF 750' = 5
  'ETF 750 / Postgraduate School' = 5
  'ICTAC / AEB Lab' = 6
  'Faculty of Science Annex 1' = 6
  'Blue House (Faculty of Science Annex 2)' = 6
  'Quadrangle / Intercontinental Hall' = 7
  'Intercontinental Hall / Quadrangle' = 7
  'FAMASSA' = 8
  'Nelson Mandela Hall' = 9
  'EDM / Mathematics Department / Lab' = 10
  'Exams and Records' = 11
  '30CQ / Archy Studio / New RC' = 12
  'Library / Awo Hall / Tet 650' = 13
  'Yaradua Hall' = 14
  'Faculty of Arts' = 15
  'Faculty of Education' = 16
  'Nursing' = 17
  'Social Sciences' = 18
  'Ent 500 / NLT Halls / Agric Halls' = 19
  'Glass House / Faculty of Computing / Faculty of Sciences' = 20
  'Senate Building' = 21
  'Senate Gate' = 22
}

function Get-StopCoordinate([string]$name) {
  if ($byIndex.ContainsKey($name)) { return $spine[$byIndex[$name]] }
  switch ($name) {
    'Sports Complex' { return @{ lat = 7.468800; lng = 5.737800 } }
    'Need Assessment Hostel / Health Center' { return @{ lat = 7.469300; lng = 5.738200 } }
    'Banks' { return @{ lat = 7.469900; lng = 5.737500 } }
    'Mascom Village' { return @{ lat = 7.470050; lng = 5.736260 } }
    default { throw "No coordinate mapped for stop: $name" }
  }
}

$routes = Invoke-RestMethod -Uri "$DatabaseUrl/routes.json?auth=$token" -TimeoutSec 30
foreach ($entry in $routes.PSObject.Properties) {
  $stops = @()
  foreach ($stop in $entry.Value.stops) {
    $coord = Get-StopCoordinate $stop.name
    $stops += [ordered]@{
      order = $stop.order
      name  = $stop.name
      lat   = $coord.lat
      lng   = $coord.lng
    }
  }
  $body = ConvertTo-Json -InputObject @($stops) -Depth 5 -Compress
  Invoke-RestMethod -Uri "$DatabaseUrl/routes/$($entry.Name)/stops.json?auth=$token" -Method Put -Body $body -ContentType application/json -TimeoutSec 30 | Out-Null
  "Pinned $($stops.Count) stops on $($entry.Name)"
}

'DONE'
