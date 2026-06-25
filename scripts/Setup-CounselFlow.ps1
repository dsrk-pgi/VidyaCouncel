# CounselFlow — first-time computer setup
# Prepares Node.js, MongoDB, dependencies, env, folders, firewall, and production build.

$ErrorActionPreference = 'Stop'
$ProjectRoot = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $ProjectRoot

function Write-Step($text) {
    Write-Host ""
    Write-Host "==> $text" -ForegroundColor Cyan
}

function Write-Ok($text) {
    Write-Host "    OK  $text" -ForegroundColor Green
}

function Write-Warn($text) {
    Write-Host "    !!  $text" -ForegroundColor Yellow
}

function Write-Fail($text) {
    Write-Host "    XX  $text" -ForegroundColor Red
}

function Test-Command($name) {
    return [bool](Get-Command $name -ErrorAction SilentlyContinue)
}

function Get-NodeMajorVersion {
    if (-not (Test-Command node)) { return 0 }
    $version = (node -v) -replace '^v', ''
    return [int]($version.Split('.')[0])
}

function Ensure-NodeJs {
    Write-Step "Checking Node.js (required v18+)"
    $major = Get-NodeMajorVersion
    if ($major -ge 18) {
        Write-Ok "Node.js $(node -v) found"
        return
    }

    Write-Warn "Node.js not found or too old."
    if (Test-Command winget) {
        Write-Host "    Installing Node.js LTS via winget..."
        winget install OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
        $env:Path = [System.Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' +
            [System.Environment]::GetEnvironmentVariable('Path', 'User')
        $major = Get-NodeMajorVersion
        if ($major -ge 18) {
            Write-Ok "Node.js $(node -v) installed"
            return
        }
    }

    throw "Install Node.js 18+ from https://nodejs.org/ then run this setup again."
}

function Ensure-MongoDb {
    Write-Step "Checking MongoDB"
    $service = Get-Service -Name 'MongoDB' -ErrorAction SilentlyContinue

    if ($service) {
        if ($service.Status -ne 'Running') {
            Write-Warn "Starting MongoDB service..."
            Start-Service MongoDB
        }
        Write-Ok "MongoDB service is running"
        return
    }

    if (Test-Command mongod) {
        Write-Warn "MongoDB installed but Windows service 'MongoDB' not found."
        Write-Warn "Ensure mongod is running on mongodb://127.0.0.1:27017"
        return
    }

    Write-Warn "MongoDB not detected."
    if (Test-Command winget) {
        $install = Read-Host "    Install MongoDB Community Server via winget? (Y/N)"
        if ($install -match '^[Yy]') {
            Write-Host "    Installing MongoDB (this may take several minutes)..."
            winget install MongoDB.Server --accept-package-agreements --accept-source-agreements
            $service = Get-Service -Name 'MongoDB' -ErrorAction SilentlyContinue
            if ($service) {
                Start-Service MongoDB
                Write-Ok "MongoDB installed and started"
                return
            }
        }
    }

    Write-Warn "Using local MongoDB URI in .env — install MongoDB from https://www.mongodb.com/try/download/community"
    Write-Warn "Or set MONGODB_URI in backend\.env to MongoDB Atlas connection string."
}

function Ensure-EnvFile {
    Write-Step "Configuring backend environment"
    $envExample = Join-Path $ProjectRoot 'backend\.env.example'
    $envFile = Join-Path $ProjectRoot 'backend\.env'

    if (Test-Path $envFile) {
        Write-Ok "backend\.env already exists (unchanged)"
        return
    }

    if (-not (Test-Path $envExample)) {
        throw "Missing backend\.env.example"
    }

    Copy-Item $envExample $envFile
    $jwt = [Convert]::ToBase64String((1..48 | ForEach-Object { Get-Random -Maximum 256 }) -as [byte[]])
    $content = Get-Content $envFile -Raw
    $content = $content -replace 'JWT_SECRET=change-this-in-production', "JWT_SECRET=$jwt"
    Set-Content -Path $envFile -Value $content -Encoding UTF8
    Write-Ok "Created backend\.env with secure JWT secret"
    Write-Warn "Default admin password is abc123@ — change ADMIN_PASSWORD in backend\.env for production"
}

function Ensure-Directories {
    Write-Step "Creating runtime folders"
    $dirs = @(
        'backend\uploads',
        'backend\exports'
    )
    foreach ($dir in $dirs) {
        $full = Join-Path $ProjectRoot $dir
        if (-not (Test-Path $full)) {
            New-Item -ItemType Directory -Path $full -Force | Out-Null
            Write-Ok "Created $dir"
        } else {
            Write-Ok "$dir exists"
        }
    }
}

function Install-NpmDependencies {
    Write-Step "Installing npm dependencies (may take a few minutes)"
    npm install
    if ($LASTEXITCODE -ne 0) { throw "npm install failed at project root" }
    Write-Ok "Root dependencies"

    npm install --prefix backend
    if ($LASTEXITCODE -ne 0) { throw "npm install failed in backend" }
    Write-Ok "Backend dependencies"

    npm install --prefix frontend
    if ($LASTEXITCODE -ne 0) { throw "npm install failed in frontend" }
    Write-Ok "Frontend dependencies"
}

function Build-Frontend {
    Write-Step "Building production frontend"
    npm run build --prefix frontend
    if ($LASTEXITCODE -ne 0) { throw "Frontend build failed" }
    Write-Ok "frontend\dist ready (served by backend on port 5000)"
}

function Ensure-FirewallRule {
    Write-Step "Windows Firewall (port 5000 for LAN / hosting)"
    $isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()
    ).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

    if (-not $isAdmin) {
        Write-Warn "Not running as Administrator — skipping firewall rule."
        Write-Warn "Re-run Setup as Admin to allow inbound connections on port 5000."
        return
    }

    $ruleName = 'CounselFlow Port 5000'
    $existing = Get-NetFirewallRule -DisplayName $ruleName -ErrorAction SilentlyContinue
    if ($existing) {
        Write-Ok "Firewall rule already exists"
        return
    }

    New-NetFirewallRule -DisplayName $ruleName -Direction Inbound -Protocol TCP -LocalPort 5000 -Action Allow | Out-Null
    Write-Ok "Firewall rule added for TCP 5000"
}

function Offer-Ngrok {
    Write-Step "Optional: ngrok (public internet access)"
    if (Test-Command ngrok) {
        Write-Ok "ngrok already installed ($(ngrok version 2>&1 | Select-Object -First 1))"
        return
    }

    if (-not (Test-Command winget)) {
        Write-Warn "Install ngrok manually from https://ngrok.com/download if needed"
        return
    }

    $install = Read-Host "    Install ngrok via winget? (Y/N)"
    if ($install -match '^[Yy]') {
        winget install Ngrok.Ngrok --accept-package-agreements --accept-source-agreements
        Write-Ok "ngrok installed — run: ngrok config add-authtoken YOUR_TOKEN"
    }
}

function Show-Summary {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "  CounselFlow setup complete!" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "  Development (API + Vite UI):" -ForegroundColor White
    Write-Host "    Double-click  Start.bat" -ForegroundColor Gray
    Write-Host "    API:  http://localhost:5000" -ForegroundColor Gray
    Write-Host "    UI:   http://localhost:5173" -ForegroundColor Gray
    Write-Host ""
    Write-Host "  Production hosting (single port):" -ForegroundColor White
    Write-Host "    Double-click  Host-CounselFlow.bat" -ForegroundColor Gray
    Write-Host "    App:  http://localhost:5000" -ForegroundColor Gray
    Write-Host ""
    Write-Host "  Admin login password: abc123@ (change in backend\.env)" -ForegroundColor Yellow
    Write-Host ""
}

# --- Main ---
Clear-Host
Write-Host "CounselFlow — Computer Setup" -ForegroundColor Green
Write-Host "Project: $ProjectRoot" -ForegroundColor DarkGray

try {
    Ensure-NodeJs
    Ensure-MongoDb
    Ensure-EnvFile
    Ensure-Directories
    Install-NpmDependencies
    Build-Frontend
    Ensure-FirewallRule
    Offer-Ngrok
    Show-Summary
} catch {
    Write-Host ""
    Write-Fail $_.Exception.Message
    Write-Host ""
    exit 1
}

exit 0
