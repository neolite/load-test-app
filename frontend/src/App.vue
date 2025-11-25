<template>
  <div class="container">
    <h1>Load Test Application</h1>
    
    <div class="form-section">
      <h2>Настройки теста</h2>
      
      <div class="form-group">
        <label>Количество запросов:</label>
        <input type="number" v-model.number="requestsCount" min="1" max="10000" :disabled="isRunning"/>
      </div>
      
      <div class="form-group">
        <label>Задержка между запросами (ms):</label>
        <input type="number" v-model.number="delayMs" min="0" max="5000" :disabled="isRunning"/>
      </div>

      <div class="form-group">
        <label>Параллельные запросы:</label>
        <input type="number" v-model.number="concurrency" min="1" max="100" :disabled="isRunning"/>
      </div>

      <div class="form-group">
        <label>API URL:</label>
        <input type="text" v-model="apiUrl" :disabled="isRunning"/>
      </div>
      
      <button @click="startTest" :disabled="isRunning" class="btn-start">
        {{ isRunning ? 'Выполняется...' : 'Старт нагрузочного теста' }}
      </button>
      
      <button @click="stopTest" :disabled="!isRunning" class="btn-stop">Остановить</button>
    </div>
    
    <div class="results-section" v-if="stats.sent > 0 || isRunning">
      <h2>Результаты</h2>
      
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-value">{{ stats.sent }}</div>
          <div class="stat-label">Отправлено</div>
        </div>
        
        <div class="stat-card success">
          <div class="stat-value">{{ stats.success }}</div>
          <div class="stat-label">Успешно</div>
        </div>
        
        <div class="stat-card error">
          <div class="stat-value">{{ stats.errors }}</div>
          <div class="stat-label">Ошибки</div>
        </div>
        
        <div class="stat-card">
          <div class="stat-value">{{ elapsedTime }}s</div>
          <div class="stat-label">Время</div>
        </div>

        <div class="stat-card">
          <div class="stat-value">{{ avgResponseTime }}ms</div>
          <div class="stat-label">Ср. время ответа</div>
        </div>

        <div class="stat-card">
          <div class="stat-value">{{ requestsPerSecond }}</div>
          <div class="stat-label">Запросов/сек</div>
        </div>
      </div>
      
      <div class="progress-bar">
        <div class="progress-fill" :style="{ width: progressPercent + '%' }"></div>
      </div>
      <div class="progress-text">{{ progressPercent.toFixed(1) }}%</div>
    </div>

    <div class="log-section" v-if="logs.length > 0">
      <h2>Лог</h2>
      <div class="log-container">
        <div v-for="(log, index) in logs.slice(-20)" :key="index" :class="['log-entry', log.type]">
          {{ log.message }}
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed } from 'vue'

export default {
  name: 'App',
  setup() {
    const requestsCount = ref(100)
    const delayMs = ref(10)
    const concurrency = ref(5)
    const apiUrl = ref('http://localhost:3000/items?limit=20&offset=0')
    
    const isRunning = ref(false)
    const shouldStop = ref(false)
    const startTime = ref(null)
    const currentTime = ref(null)
    const responseTimes = ref([])
    
    const stats = ref({ sent: 0, success: 0, errors: 0 })
    const logs = ref([])
    
    let timerInterval = null

    const elapsedTime = computed(() => {
      if (!startTime.value) return '0.0'
      const end = currentTime.value || Date.now()
      return ((end - startTime.value) / 1000).toFixed(1)
    })

    const progressPercent = computed(() => {
      if (requestsCount.value === 0) return 0
      return (stats.value.sent / requestsCount.value) * 100
    })

    const avgResponseTime = computed(() => {
      if (responseTimes.value.length === 0) return 0
      const sum = responseTimes.value.reduce((a, b) => a + b, 0)
      return Math.round(sum / responseTimes.value.length)
    })

    const requestsPerSecond = computed(() => {
      const elapsed = parseFloat(elapsedTime.value)
      if (elapsed === 0) return 0
      return (stats.value.success / elapsed).toFixed(1)
    })

    const addLog = (message, type = 'info') => {
      logs.value.push({ message: `[${new Date().toLocaleTimeString()}] ${message}`, type })
    }

    const makeRequest = async () => {
      const requestStart = Date.now()
      try {
        const response = await fetch(apiUrl.value)
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        await response.json()
        const responseTime = Date.now() - requestStart
        responseTimes.value.push(responseTime)
        stats.value.success++
        return { success: true, time: responseTime }
      } catch (error) {
        stats.value.errors++
        addLog(`Ошибка: ${error.message}`, 'error')
        return { success: false, error: error.message }
      }
    }

    const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms))

    const startTest = async () => {
      stats.value = { sent: 0, success: 0, errors: 0 }
      responseTimes.value = []
      logs.value = []
      isRunning.value = true
      shouldStop.value = false
      startTime.value = Date.now()
      currentTime.value = Date.now()
      
      timerInterval = setInterval(() => { currentTime.value = Date.now() }, 100)

      addLog(`Запуск теста: ${requestsCount.value} запросов, задержка ${delayMs.value}ms, параллельность ${concurrency.value}`)

      try {
        let sent = 0
        
        while (sent < requestsCount.value && !shouldStop.value) {
          const batch = []
          const batchSize = Math.min(concurrency.value, requestsCount.value - sent)
          
          for (let i = 0; i < batchSize; i++) {
            batch.push(makeRequest())
            stats.value.sent++
            sent++
          }
          
          await Promise.all(batch)
          
          if (delayMs.value > 0 && sent < requestsCount.value) {
            await sleep(delayMs.value)
          }
        }

        addLog(`Тест завершён! Успешно: ${stats.value.success}, Ошибок: ${stats.value.errors}`, 'success')
        
      } catch (error) {
        addLog(`Критическая ошибка: ${error.message}`, 'error')
      } finally {
        isRunning.value = false
        clearInterval(timerInterval)
        currentTime.value = Date.now()
      }
    }

    const stopTest = () => {
      shouldStop.value = true
      addLog('Остановка теста...', 'warning')
    }

    return {
      requestsCount, delayMs, concurrency, apiUrl, isRunning, stats, logs,
      elapsedTime, progressPercent, avgResponseTime, requestsPerSecond,
      startTest, stopTest
    }
  }
}
</script>

<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); min-height: 100vh; color: #fff; }
.container { max-width: 800px; margin: 0 auto; padding: 40px 20px; }
h1 { text-align: center; margin-bottom: 30px; font-size: 2.5rem; }
h2 { margin-bottom: 20px; color: #64ffda; }
.form-section, .results-section, .log-section { background: rgba(255, 255, 255, 0.05); border-radius: 16px; padding: 30px; margin-bottom: 20px; backdrop-filter: blur(10px); }
.form-group { margin-bottom: 20px; }
.form-group label { display: block; margin-bottom: 8px; color: #a0a0a0; }
.form-group input { width: 100%; padding: 12px 16px; border: 2px solid rgba(255, 255, 255, 0.1); border-radius: 8px; background: rgba(0, 0, 0, 0.3); color: #fff; font-size: 16px; transition: border-color 0.3s; }
.form-group input:focus { outline: none; border-color: #64ffda; }
.form-group input:disabled { opacity: 0.5; }
button { padding: 14px 28px; border: none; border-radius: 8px; font-size: 16px; font-weight: 600; cursor: pointer; transition: all 0.3s; margin-right: 10px; margin-top: 10px; }
.btn-start { background: linear-gradient(135deg, #64ffda, #00bcd4); color: #1a1a2e; }
.btn-start:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 10px 30px rgba(100, 255, 218, 0.3); }
.btn-stop { background: linear-gradient(135deg, #ff6b6b, #ee5a5a); color: #fff; }
.btn-stop:disabled, .btn-start:disabled { opacity: 0.5; cursor: not-allowed; }
.stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; margin-bottom: 20px; }
.stat-card { background: rgba(0, 0, 0, 0.3); border-radius: 12px; padding: 20px; text-align: center; }
.stat-card.success { border-left: 4px solid #64ffda; }
.stat-card.error { border-left: 4px solid #ff6b6b; }
.stat-value { font-size: 2rem; font-weight: 700; color: #64ffda; }
.stat-label { color: #a0a0a0; margin-top: 5px; font-size: 0.9rem; }
.progress-bar { height: 8px; background: rgba(0, 0, 0, 0.3); border-radius: 4px; overflow: hidden; }
.progress-fill { height: 100%; background: linear-gradient(90deg, #64ffda, #00bcd4); border-radius: 4px; transition: width 0.3s; }
.progress-text { text-align: center; margin-top: 10px; color: #a0a0a0; }
.log-container { max-height: 200px; overflow-y: auto; background: rgba(0, 0, 0, 0.3); border-radius: 8px; padding: 15px; }
.log-entry { font-family: 'Monaco', 'Menlo', monospace; font-size: 12px; padding: 4px 0; border-bottom: 1px solid rgba(255, 255, 255, 0.05); }
.log-entry.error { color: #ff6b6b; }
.log-entry.success { color: #64ffda; }
.log-entry.warning { color: #ffd93d; }
@media (max-width: 600px) { .stats-grid { grid-template-columns: repeat(2, 1fr); } h1 { font-size: 1.8rem; } }
</style>
