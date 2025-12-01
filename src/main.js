import { createApp } from 'vue'
import App from './App.vue'
import PrimeVue from 'primevue/config'
import Aura from '@primevue/themes/aura'

// PrimeVue 4 樣式與自訂全域樣式
import 'primeicons/primeicons.css';
import './style.css'

// 全域註冊你需要的元件（也可在單一組件內註冊）
import Tree from 'primevue/tree'
import Inplace from 'primevue/inplace'
import InputText from 'primevue/inputtext'
import Button from 'primevue/button'
import ToastService from 'primevue/toastservice'
import Toast from 'primevue/toast'

const app = createApp(App)
app.use(PrimeVue, {
  theme: {
    preset: Aura
  }
})
app.use(ToastService)

app.component('Tree', Tree)
app.component('Inplace', Inplace)
app.component('InputText', InputText)
app.component('Button', Button)
app.component('Toast', Toast)

app.mount('#app')
