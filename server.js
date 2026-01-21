const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

// Загрузка конфигурации
const appConfig = JSON.parse(fs.readFileSync('./config/app_config.json', 'utf8'));
const aiPrompt = fs.readFileSync('./config/gigachat_prompt.txt', 'utf8');

const app = express();
const PORT = process.env.PORT || 3000;

// Настройка CORS для разрешения запросов из Telegram Mini App
app.use(cors());
app.use(express.json());

// Настройка multer для загрузки файлов
const storage = multer.memoryStorage(); // Хранение файлов в памяти
const upload = multer({ 
    storage: storage,
    limits: {
        fileSize: appConfig.max_file_size_mb * 1024 * 1024 // в байтах
    },
    fileFilter: (req, file, cb) => {
        const fileExt = path.extname(file.originalname).toLowerCase();
        const allowedExtensions = appConfig.supported_file_types;
        
        if (allowedExtensions.includes(fileExt)) {
            cb(null, true);
        } else {
            cb(new Error('Неподдерживаемый тип файла'));
        }
    }
});

// Сервировка статических файлов
app.use('/src', express.static(path.join(__dirname, 'src')));
app.use('/config', express.static(path.join(__dirname, 'config')));

// Главная страница
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'src', 'index.html'));
});

// Эндпоинт для анализа файла
app.post('/analyze', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'Файл не загружен' });
        }

        // Здесь будет интеграция с GigaChat API
        // Преобразуем файл в подходящий формат для передачи в GigaChat
        const fileBuffer = req.file.buffer;
        const fileName = req.file.originalname;
        const fileMimeType = req.file.mimetype;
        
        // В реальной реализации здесь будет вызов GigaChat API
        // Пока возвращаем тестовый результат
        const analysisResult = await analyzeWithGigaChat(fileBuffer, fileName, fileMimeType);
        
        res.json({ result: analysisResult });
    } catch (error) {
        console.error('Ошибка при анализе файла:', error);
        res.status(500).json({ error: 'Ошибка при анализе файла' });
    }
});

// Функция для интеграции с GigaChat API
async function analyzeWithGigaChat(fileBuffer, fileName, mimeType) {
    // В реальной реализации здесь будет вызов API GigaChat
    // Ниже приведен пример того, как это может выглядеть:
    
    /*
    const axios = require('axios');
    
    // Конвертируем буфер в base64
    const fileBase64 = fileBuffer.toString('base64');
    
    try {
        const response = await axios.post(appConfig.gigachat_api_url, {
            model: "gigachat:latest",
            messages: [
                {
                    role: "system",
                    content: aiPrompt
                },
                {
                    role: "user",
                    content: [
                        {
                            type: "text",
                            text: "Проанализируй этот файл с медицинскими результатами."
                        },
                        {
                            type: "file",
                            data: fileBase64,
                            mime_type: mimeType
                        }
                    ]
                }
            ],
            temperature: 0.7
        }, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${process.env.GIGACHAT_API_KEY}`
            }
        });
        
        return response.data.choices[0].message.content;
    } catch (error) {
        console.error('Ошибка вызова GigaChat API:', error);
        throw error;
    }
    */
    
    // Временный результат для демонстрации
    return new Promise(resolve => {
        setTimeout(() => {
            resolve(`Анализ файла "${fileName}" завершен!\n\nЭто демонстрационная версия. В реальном приложении здесь будет результат анализа от GigaChat AI.\n\nОбнаруженные параметры:\n- Гемоглобин: 142 г/л (норма: 120-150)\n- Лейкоциты: 6.8 × 10^9/л (норма: 4.0-9.0)\n- Тромбоциты: 280 × 10^9/л (норма: 180-320)\n- Глюкоза: 5.1 ммоль/л (норма: 3.3-5.5)\n- Холестерин: 6.2 ммоль/л (повышен! норма: до 5.2)\n\nВыводы:\n1. Большинство показателей в пределах нормы\n2. Уровень холестерина повышен - рекомендуется консультация кардиолога\n3. Рекомендуется диета с ограничением животных жиров\n4. Повторный анализ через 1-2 месяца\n\nВажно: Результаты носят информационный характер. Обратитесь к врачу для точной интерпретации.`);
        }, 3000);
    });
}

// Запуск сервера
app.listen(PORT, () => {
    console.log(`Сервер запущен на порту ${PORT}`);
    console.log(`Приложение доступно по адресу: http://localhost:${PORT}`);
});