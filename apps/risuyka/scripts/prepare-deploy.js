/**
 * Скрипт подготовки деплоя Рисуй-ка
 * Копирует собранную статику клиента и PHP-API совместных игр в
 * ../../dist/risuika/ (откуда раздаётся основной сайт)
 */

const fs = require('fs');
const path = require('path');

const CLIENT_DIST = path.resolve(__dirname, '../client/dist');
const API_DIR = path.resolve(__dirname, '../api');
// Корневой dist/ репозитория: оттуда статика уходит на хостинг
// (/www/game.bukwosha.ru/risuika/). __dirname = apps/risuyka/scripts.
const TARGET_DIR = path.resolve(__dirname, '../../../dist/risuika');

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

// PHP-API совместных игр: кладём рядом со статикой (/risuika/api).
// Файлы api/data/rooms (комнаты) на сервере переживают деплой.
const TARGET_API = path.join(TARGET_DIR, 'api');
if (fs.existsSync(API_DIR)) {
  copyDir(API_DIR, TARGET_API);
  // Данные комнат не тащим в сборку — на сервере своя папка.
  const staleRooms = path.join(TARGET_API, 'data', 'rooms');
  if (fs.existsSync(staleRooms)) {
    fs.rmSync(staleRooms, { recursive: true, force: true });
  }
  const dataDir = path.join(TARGET_API, 'data');
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  console.log('🐘 PHP-API скопировано в dist/risuika/api/');
}

console.log('✅ Готово! Файлы скопированы в dist/risuika/');
console.log('');
console.log('Для деплоя:');
console.log('  1. Выложите dist/risuika/ на хостинг (FTP) в /www/game.bukwosha.ru/risuika/');
console.log('  2. Проверьте, что папка risuika/api/data/rooms доступна на запись PHP (chmod 775)');
console.log('  3. Откройте игру, создайте комнату — ссылка вида /risuika/?room=КОД');
