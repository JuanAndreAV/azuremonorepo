// ============================================================================
// Laboratorio Bicep: red privada + PostgreSQL con Private Link + Container Apps
// Variante "como pide la v3": PostgreSQL en modo de acceso público DESHABILITADO
// con endpoint privado (Private Link), en lugar de integración con red virtual.
//
// Uso (desde la carpeta del proyecto):
//   az group create -n rg-lab-bicep -l centralus --tags ambiente=bicep proyecto=lab-azure
//   az deployment group what-if -g rg-lab-bicep -f infra/bicep/main.bicep -p adminPassword=<la-contraseña>
//   (si la suscripción ya tiene un entorno de Container Apps en la región, agregar: incluirContainerApps=false)
//   az deployment group create  -g rg-lab-bicep -f infra/bicep/main.bicep -p adminPassword=<la-contraseña>
//   az group delete -n rg-lab-bicep --yes      # al terminar: borra todo
// ============================================================================

// ---------- Parámetros: lo que cambia entre ambientes ----------

@description('Nombre del ambiente; se usa en los nombres y en las etiquetas.')
param ambiente string = 'bicep'

@description('Región de todos los recursos.')
param location string = resourceGroup().location

@description('Sufijo para nombres que deben ser únicos en todo Azure.')
param sufijo string = 'ja'

@description('Crear el entorno de Container Apps y la app de ejemplo. En la suscripción de prueba solo se permite 1 entorno por región: si ya existe otro, desplegar con false.')
param incluirContainerApps bool = true

@description('Usuario administrador de PostgreSQL.')
param adminLogin string = 'labadmin'

@secure()
@description('Contraseña del administrador de PostgreSQL. No se escribe en el archivo: se pasa al desplegar.')
param adminPassword string

// ---------- Variables: nombres derivados de los parámetros ----------

var tags = {
  ambiente: ambiente
  proyecto: 'lab-azure'
}
var nombreVnet = 'vnet-lab-${ambiente}'
var nombrePsql = 'psql-lab-${ambiente}-${sufijo}'
var nombreLog = 'log-lab-${ambiente}'
var nombreCae = 'cae-lab-${ambiente}'
var nombreApp = 'ca-hola-${ambiente}'

// ---------- 1. Log Analytics: registros de los contenedores ----------

resource log 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: nombreLog
  location: location
  tags: tags
  properties: {
    sku: { name: 'PerGB2018' }
    retentionInDays: 30
  }
}

// ---------- 2. Red virtual con dos subredes ----------

resource vnet 'Microsoft.Network/virtualNetworks@2023-11-01' = {
  name: nombreVnet
  location: location
  tags: tags
  properties: {
    addressSpace: { addressPrefixes: [ '10.20.0.0/16' ] }
    subnets: [
      {
        // Container Apps: subred /23 delegada al servicio
        name: 'snet-apps'
        properties: {
          addressPrefix: '10.20.0.0/23'
          delegations: [
            {
              name: 'containerapps'
              properties: { serviceName: 'Microsoft.App/environments' }
            }
          ]
        }
      }
      {
        // Endpoints privados (PostgreSQL). Sin delegación.
        // Políticas de red habilitadas para que los NSG apliquen a los endpoints.
        name: 'snet-endpoints'
        properties: {
          addressPrefix: '10.20.2.0/27'
          privateEndpointNetworkPolicies: 'Enabled'
        }
      }
    ]
  }
}

var idSubredApps = resourceId('Microsoft.Network/virtualNetworks/subnets', vnet.name, 'snet-apps')
var idSubredEndpoints = resourceId('Microsoft.Network/virtualNetworks/subnets', vnet.name, 'snet-endpoints')

// ---------- 3. PostgreSQL Flexible Server, sin acceso público ----------

resource psql 'Microsoft.DBforPostgreSQL/flexibleServers@2024-08-01' = {
  name: nombrePsql
  location: location
  tags: tags
  sku: {
    name: 'Standard_B1ms'
    tier: 'Burstable'
  }
  properties: {
    version: '16'
    administratorLogin: adminLogin
    administratorLoginPassword: adminPassword
    storage: { storageSizeGB: 32 }
    backup: {
      backupRetentionDays: 7
      geoRedundantBackup: 'Disabled' // se define al crear; no se puede cambiar después
    }
    highAvailability: { mode: 'Disabled' }
    network: {
      // Modo "acceso público" con el acceso público apagado:
      // el único camino es el endpoint privado de abajo.
      publicNetworkAccess: 'Disabled'
    }
  }
}

resource db 'Microsoft.DBforPostgreSQL/flexibleServers/databases@2024-08-01' = {
  parent: psql
  name: 'tareas'
}

// ---------- 4. DNS privado para que el nombre del servidor apunte a la IP privada ----------

resource zonaDns 'Microsoft.Network/privateDnsZones@2020-06-01' = {
  name: 'privatelink.postgres.database.azure.com'
  location: 'global'
  tags: tags
}

resource vinculoDns 'Microsoft.Network/privateDnsZones/virtualNetworkLinks@2020-06-01' = {
  parent: zonaDns
  name: 'vinculo-${nombreVnet}'
  location: 'global'
  properties: {
    virtualNetwork: { id: vnet.id }
    registrationEnabled: false
  }
}

// ---------- 5. Endpoint privado (Private Link) hacia PostgreSQL ----------

resource pePsql 'Microsoft.Network/privateEndpoints@2023-11-01' = {
  name: 'pe-${nombrePsql}'
  location: location
  tags: tags
  properties: {
    subnet: { id: idSubredEndpoints }
    privateLinkServiceConnections: [
      {
        name: 'conexion-psql'
        properties: {
          privateLinkServiceId: psql.id
          groupIds: [ 'postgresqlServer' ]
        }
      }
    ]
  }
}

// Registra automáticamente la IP privada del endpoint en la zona DNS
resource peDns 'Microsoft.Network/privateEndpoints/privateDnsZoneGroups@2023-11-01' = {
  parent: pePsql
  name: 'default'
  properties: {
    privateDnsZoneConfigs: [
      {
        name: 'postgres'
        properties: { privateDnsZoneId: zonaDns.id }
      }
    ]
  }
}

// ---------- 6. Entorno de Container Apps dentro de la red ----------

resource cae 'Microsoft.App/managedEnvironments@2024-03-01' = if (incluirContainerApps) {
  name: nombreCae
  location: location
  tags: tags
  properties: {
    appLogsConfiguration: {
      destination: 'log-analytics'
      logAnalyticsConfiguration: {
        customerId: log.properties.customerId
        sharedKey: log.listKeys().primarySharedKey
      }
    }
    vnetConfiguration: {
      infrastructureSubnetId: idSubredApps
      internal: false
    }
    workloadProfiles: [
      {
        name: 'Consumption'
        workloadProfileType: 'Consumption'
      }
    ]
  }
}

// ---------- 7. Una app de ejemplo (imagen pública de Microsoft) ----------
// Sirve para comprobar el entorno sin depender del ACR ni de identidades.

resource app 'Microsoft.App/containerApps@2024-03-01' = if (incluirContainerApps) {
  name: nombreApp
  location: location
  tags: tags
  properties: {
    managedEnvironmentId: cae.id
    workloadProfileName: 'Consumption'
    configuration: {
      ingress: {
        external: true
        targetPort: 80
      }
    }
    template: {
      containers: [
        {
          name: 'hola'
          image: 'mcr.microsoft.com/k8se/quickstart:latest'
          resources: {
            cpu: json('0.25')
            memory: '0.5Gi'
          }
        }
      ]
      scale: {
        minReplicas: 0
        maxReplicas: 2
      }
    }
  }
}

// ---------- Salidas: datos útiles después de desplegar ----------

output urlApp string = incluirContainerApps ? 'https://${app.properties.configuration.ingress.fqdn}' : 'Container Apps no se creó en este despliegue'
output servidorPsql string = psql.properties.fullyQualifiedDomainName
