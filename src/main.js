// Загрузка конфигурации и сообщений
let appConfig = {};
let welcomeMessage = '';
let aiPrompt = '';

// Инициализация приложения
document.addEventListener('DOMContentLoaded', async function() {
    // Загрузка конфигурации
    try {
        const configResponse = await fetch('../config/app_config.json');
        appConfig = await configResponse.json();
        
        const welcomeResponse = await fetch('../config/welcome_message.txt');
        welcomeMessage = await welcomeResponse.text();
        
        const promptResponse = await fetch('../config/gigachat_prompt.txt');
        aiPrompt = await promptResponse.text();
        
        // Отображение приветственного сообщения
        document.getElementById('welcomeMessage').textContent = welcomeMessage;
        
        // Настройка Telegram Web App
        if (window.Telegram && window.Telegram.WebApp) {
            window.Telegram.WebApp.ready();
            window.Telegram.WebApp.expand();
        }
    } catch (error) {
        console.error('Ошибка загрузки конфигурации:', error);
        showError('Ошибка загрузки приложения. Пожалуйста, перезапустите.');
    }
    
    // Настройка обработчиков событий
    setupEventListeners();
});

function setupEventListeners() {
    const fileInput = document.getElementById('fileInput');
    const fileName = document.getElementById('fileName');
    const analyzeBtn = document.getElementById('analyzeBtn');
    
    fileInput.addEventListener('change', function(e) {
        if (e.target.files.length > 0) {
            const file = e.target.files[0];
            fileName.textContent = `Выбран файл: ${file.name} (${formatFileSize(file.size)})`;
            
            // Проверка размера файла
            const maxSize = appConfig.max_file_size_mb * 1024 * 1024; // в байтах
            if (file.size > maxSize) {
                showError(`Файл слишком большой. Максимальный размер: ${appConfig.max_file_size_mb}MB`);
                analyzeBtn.style.display = 'none';
                return;
            }
            
            // Проверка типа файла
            const fileExt = getFileExtension(file.name).toLowerCase();
            if (!appConfig.supported_file_types.includes(fileExt)) {
                showError(`Неподдерживаемый тип файла. Поддерживаемые форматы: ${appConfig.supported_file_types.join(', ')}`);
                analyzeBtn.style.display = 'none';
                return;
            }
            
            analyzeBtn.style.display = 'inline-block';
        } else {
            fileName.textContent = 'Файл не выбран';
            analyzeBtn.style.display = 'none';
        }
    });
    
    analyzeBtn.addEventListener('click', analyzeFile);
}

function getFileExtension(filename) {
    return '.' + filename.split('.').pop().toLowerCase();
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

async function analyzeFile() {
    const fileInput = document.getElementById('fileInput');
    const loadingElement = document.getElementById('loading');
    const resultSection = document.getElementById('resultSection');
    const resultContent = document.getElementById('resultContent');
    const analyzeBtn = document.getElementById('analyzeBtn');
    
    if (fileInput.files.length === 0) {
        showError('Пожалуйста, выберите файл для анализа');
        return;
    }
    
    const file = fileInput.files[0];
    
    // Показываем индикатор загрузки
    loadingElement.style.display = 'block';
    analyzeBtn.disabled = true;
    resultSection.style.display = 'none';
    hideError();
    
    try {
        // Преобразование файла в base64
        const base64Data = await fileToBase64(file);
        
        // Отправка файла на сервер для анализа
        const analysisResult = await sendToGigaChat(base64Data, file.name);
        
        // Отображение результата
        resultContent.textContent = analysisResult;
        resultSection.style.display = 'block';
    } catch (error) {
        console.error('Ошибка анализа файла:', error);
        showError('Ошибка при анализе файла. Пожалуйста, попробуйте снова.');
    } finally {
        loadingElement.style.display = 'none';
        analyzeBtn.disabled = false;
    }
}

function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            // Убираем префикс data:*/*;base64, чтобы получить только base64 строку
            const base64String = reader.result.split(',')[1];
            resolve(base64String);
        };
        reader.onerror = error => reject(error);
    });
}

async function sendToGigaChat(fileBase64, fileName) {
    // Отправляем файл на сервер для анализа с помощью GigaChat
    const formData = new FormData();
    // Так как мы работаем с файлом, который уже был выбран пользователем,
    // нам нужно создать Blob из base64 строки и отправить его
    const fileInput = document.getElementById('fileInput');
    const file = fileInput.files[0];
    formData.append('file', file, file.name);
    
    const response = await fetch('/analyze', {
        method: 'POST',
        body: formData
    });
    
    if (!response.ok) {
        throw new Error(`Ошибка сервера: ${response.status}`);
    }
    
    const data = await response.json();
    return data.result;
}

function showError(message) {
    const errorElement = document.getElementById('errorMessage');
    errorElement.textContent = message;
    errorElement.style.display = 'block';
}

function hideError() {
    const errorElement = document.getElementById('errorMessage');
    errorElement.style.display = 'none';
}