import './styles/main.scss'
import { mountGame } from './ui/app'

const root = document.querySelector<HTMLDivElement>('#app')
if (!root) throw new Error('#app element is missing')

mountGame(root)
