/**
 * Скрипт подготовки деплоя Рисуй-ка
 * Копирует собранную статику клиента в ../../dist/risuika/
 * (откуда раздаётся основной сайт)
 */

const fs = require('fs');
const path = require('path');

const CLIENT_DIST = path.resolve(__dirname, '../client/dist');
const TARGET_DIR = path.resolve(__dirname, '../../dist/risuika');

function copyDir(src, dest) {
  if (!fs.existsSync(src)) {
    console.error(`❌ Исходная папка не найдена: ${src}`);
    process.exit(1);
  }
  
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }
  
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

console.log('📦 Подготовка деплоя Рисуй-ка...');
console.log(`   Источник: ${CLIENT_DIST}`);
console.log(`   Цель: ${TARGET_DIR}`);

// Удаляем старую версию
if (fs.existsSync(TARGET_DIR)) {
  fs.rmSync(TARGET_DIR, { recursive: true, force: true });
  console.log('🗑️  Старая версия удалена');
}

// Копируем
copyDir(CLIENT_DIST, TARGET_DIR);

console.log('✅ Готово! Файлы скопированы в dist/risuika/');
console.log('');
console.log('Для полного деплоя:');
console.log('  1. Перезагрузи бэкенд (pm2 restart risuyka-server)');
console.log('  2. Nginx уже настроен на раздачу dist/risuika/ по пути /risuika/');
