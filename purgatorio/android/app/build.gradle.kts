import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Firma: la llave no se sube al repositorio. Sin ella se compila con la de depuración.
val firma = Properties().apply { rootProject.file("firma.properties").takeIf { it.exists() }?.inputStream()?.use { load(it) } }

android {
    namespace = "com.enriquegq.purgatorio"
    compileSdk = 36
    buildToolsVersion = "36.0.0"
    defaultConfig {
        applicationId = "com.enriquegq.purgatorio"
        minSdk = 26
        targetSdk = 35 // con 37 la sala local necesita pedir además el permiso ACCESS_LOCAL_NETWORK
        versionCode = 7
        versionName = "2.3"
    }
    signingConfigs {
        if (firma.isNotEmpty()) create("propia") {
            storeFile = rootProject.file(firma.getProperty("archivo"))
            storePassword = firma.getProperty("clave")
            keyAlias = firma.getProperty("alias")
            keyPassword = firma.getProperty("clave")
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.findByName("propia") ?: signingConfigs.getByName("debug")
        }
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    androidResources { ignoreAssetsPattern = "!package.json:!.*" }
}
kotlin { compilerOptions { jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17 } }
