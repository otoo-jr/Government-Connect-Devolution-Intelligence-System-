# PowerShell Script to Create Kenya County Devolution Folder Structure
# This script creates the complete hierarchical folder structure for all 47 counties

$ErrorActionPreference = "Stop"

# Root directory
$RootDir = "counties"

# All 47 Official Kenya Counties (snake_case)
$Counties = @(
    "mombasa",
    "kwale",
    "kilifi",
    "tana_river",
    "lamu",
    "taita_taveta",
    "garissa",
    "wajir",
    "mandera",
    "marsabit",
    "isiolo",
    "meru",
    "tharaka_nithi",
    "embu",
    "kitui",
    "machakos",
    "makueni",
    "nyandarua",
    "nyeri",
    "kirinyaga",
    "muranga",
    "kiambu",
    "turkana",
    "west_pokot",
    "samburu",
    "trans_nzoia",
    "uasin_gishu",
    "elgeyo_marakwet",
    "nandi",
    "baringo",
    "laikipia",
    "nakuru",
    "narok",
    "kajiado",
    "kericho",
    "bomet",
    "kakamega",
    "vihiga",
    "bungoma",
    "busia",
    "siaya",
    "kisumu",
    "homa_bay",
    "migori",
    "kisii",
    "nyamira",
    "nairobi"
)

# All 14 Sectors
$Sectors = @(
    "education",
    "health",
    "agriculture_and_cooperatives",
    "gender_youth_sports_culture_social",
    "land_housing_urban_development",
    "trade_investment_manufacturing",
    "transport_infrastructure_energy",
    "water_forestry_natural_resources",
    "environment_climate_change",
    "finance_planning_economic_affairs",
    "blue_economy",
    "legal_constitutional_affairs",
    "human_resource_public_service",
    "tourism"
)

# All 5 Subfolders
$Subfolders = @(
    "raw_data",
    "cleaned_data",
    "metadata",
    "documents",
    "analytics"
)

# Statistics
$TotalCounties = 0
$TotalSectors = 0
$TotalSubfolders = 0

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "Kenya County Devolution Folder Structure" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Creating folder structure for:" -ForegroundColor Yellow
Write-Host "  - 47 Counties" -ForegroundColor White
Write-Host "  - 14 Sectors per county" -ForegroundColor White
Write-Host "  - 5 Subfolders per sector" -ForegroundColor White
Write-Host "  - Total: 3,290 folders" -ForegroundColor White
Write-Host ""

# Create root directory
if (!(Test-Path $RootDir)) {
    New-Item -ItemType Directory -Path $RootDir -Force | Out-Null
    Write-Host "Created root directory: $RootDir" -ForegroundColor Green
}

# Iterate through all counties
foreach ($County in $Counties) {
    $CountyPath = Join-Path $RootDir $County
    
    if (!(Test-Path $CountyPath)) {
        New-Item -ItemType Directory -Path $CountyPath -Force | Out-Null
    }
    $TotalCounties++
    
    # Iterate through all sectors
    foreach ($Sector in $Sectors) {
        $SectorPath = Join-Path $CountyPath $Sector
        
        if (!(Test-Path $SectorPath)) {
            New-Item -ItemType Directory -Path $SectorPath -Force | Out-Null
        }
        $TotalSectors++
        
        # Iterate through all subfolders
        foreach ($Subfolder in $Subfolders) {
            $SubfolderPath = Join-Path $SectorPath $Subfolder
            
            if (!(Test-Path $SubfolderPath)) {
                New-Item -ItemType Directory -Path $SubfolderPath -Force | Out-Null
            }
            $TotalSubfolders++
        }
    }
    
    Write-Host "  Created: $County ($($Sectors.Count) sectors, $($Sectors.Count * $Subfolders.Count) subfolders)" -ForegroundColor Gray
}

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "STRUCTURE CREATION COMPLETE" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Summary:" -ForegroundColor Yellow
Write-Host "  Counties created:   $TotalCounties" -ForegroundColor White
Write-Host "  Sectors created:    $TotalSectors" -ForegroundColor White
Write-Host "  Subfolders created: $TotalSubfolders" -ForegroundColor White
Write-Host ""

# Verification
$ActualCounties = (Get-ChildItem -Path $RootDir -Directory).Count
$ActualSectors = (Get-ChildItem -Path $RootDir -Directory -Recurse | Where-Object { $_.Parent.Parent.Name -eq "counties" }).Count
$ActualSubfolders = (Get-ChildItem -Path $RootDir -Directory -Recurse | Where-Object { $_.Parent.Parent.Parent.Name -eq "counties" }).Count

Write-Host "Verification:" -ForegroundColor Yellow
Write-Host "  Expected counties: 47, Actual: $ActualCounties" -ForegroundColor $(if ($ActualCounties -eq 47) { "Green" } else { "Red" })
Write-Host "  Expected sectors: 658, Actual: $ActualSectors" -ForegroundColor $(if ($ActualSectors -eq 658) { "Green" } else { "Red" })
Write-Host "  Expected subfolders: 3290, Actual: $ActualSubfolders" -ForegroundColor $(if ($ActualSubfolders -eq 3290) { "Green" } else { "Red" })
Write-Host ""

if ($ActualCounties -eq 47 -and $ActualSectors -eq 658 -and $ActualSubfolders -eq 3290) {
    Write-Host "ALL REQUIREMENTS MET - STRUCTURE IS COMPLETE" -ForegroundColor Green
} else {
    Write-Host "WARNING: Structure verification failed!" -ForegroundColor Red
}

Write-Host ""
Write-Host "Dashboard Data Governance:" -ForegroundColor Cyan
Write-Host "  This folder structure is the SINGLE SOURCE OF TRUTH for:" -ForegroundColor White
Write-Host "    - Admin Dashboard" -ForegroundColor Gray
Write-Host "    - Staff Dashboard" -ForegroundColor Gray
Write-Host "    - Super Admin Dashboard" -ForegroundColor Gray
Write-Host "    - Governor Dashboard" -ForegroundColor Gray
Write-Host ""
Write-Host "  All dashboards MUST query data ONLY from this structure." -ForegroundColor Yellow
Write-Host "  NO external data or hallucination is permitted." -ForegroundColor Yellow
Write-Host ""
