// -------------------------------------------------------------
// HachikoBot · rich (tareas live) — adaptado de Aethero (Syllkom/Orwyth, MIT)
// Edita un mensaje en vivo con etapas progresivas (equivalente AIRich)
// -------------------------------------------------------------
import { reactWait, reactDone, reactError, sleep } from '../../lib/ae/helpers.js'

const activeTasks = new Map<string, { running: boolean; key: any }>()

const STAGES = [
    'Verificando integridad de paquetes (10%)...',
    'Sincronizando estado SQLite WAL (20%)...',
    'Optimizando buffers en memoria V8 (35%)...',
    'Analizando árbol de módulos activos (50%)...',
    'Comprobando sockets y canales (65%)...',
    'Validando persistencia en la base de datos (80%)...',
    'Procesando paquetes de red (90%)...',
    'Ciclo completado. Reiniciando secuencia (100%)...',
]

export default {
    command: ['rich', 'task'],
    description: 'Ejecuta y detiene tareas progresivas en vivo (mensaje que se auto-actualiza)',
    category: 'owner',
    isOwner: true,
    run: async (sock: any, m: any, ctx: any) => {
        const flag = (ctx.args?.[0] || '').toLowerCase()
        const chatId = m.chat

        if (['--stop', 'stop', 'detener', 'cancelar'].includes(flag)) {
            const currentTask = activeTasks.get(chatId)
            if (!currentTask) {
                return m.reply('[!] No hay ninguna tarea de edición activa en este chat.')
            }
            currentTask.running = false
            if (currentTask.key) {
                await sock.sendMessage(chatId, { delete: currentTask.key }).catch(() => {})
            }
            activeTasks.delete(chatId)
            return m.reply('✦ Tarea detenida y mensaje eliminado exitosamente.')
        }

        if (['--send', 'send', 'start', 'iniciar'].includes(flag)) {
            if (activeTasks.has(chatId)) {
                return m.reply('[!] Ya existe una tarea en ejecución en este chat.\n\n- Para detenerla usa: .rich --stop')
            }

            await reactWait(sock, m)

            const sent = await sock.sendMessage(
                chatId,
                {
                    text:
                        '✦ *TAREA PROGRESIVA EN VIVO*\n\n● Estado: En Ejecución\n● Modo: Bucle continuo de actualización\n● Control: Usa .rich --stop para finalizar y eliminar.\n\n● Iniciando secuencia de tareas (0%)...',
                },
                { quoted: m }
            )

            await reactDone(sock, m)

            const task = { running: true, key: sent.key }
            activeTasks.set(chatId, task)

            let stageIndex = 0
            ;(async () => {
                try {
                    while (task.running) {
                        await sleep(1000)
                        if (!task.running) break

                        const currentStage = STAGES[stageIndex % STAGES.length]
                        stageIndex++

                        await sock
                            .sendMessage(chatId, {
                                text:
                                    '✦ *TAREA PROGRESIVA EN VIVO*\n\n● Estado: En Ejecución\n● Modo: Bucle continuo de actualización\n● Control: Usa .rich --stop para finalizar y eliminar.\n\n● ' +
                                    currentStage,
                            })
                            .catch(() => {})

                        // Edición en vivo del mensaje (API nativa de Baileys)
                        try {
                            await sock.sendMessage(
                                chatId,
                                {
                                    edit: sent.key,
                                    text:
                                        '✦ *TAREA PROGRESIVA EN VIVO*\n\n● Estado: En Ejecución\n● Modo: Bucle continuo de actualización\n● Control: Usa .rich --stop para finalizar y eliminar.\n\n● ' +
                                        currentStage,
                                },
                                {}
                            )
                        } catch {}
                    }
                } finally {
                    activeTasks.delete(chatId)
                }
            })()

            return
        }

        const helpText = [
            '✦ *CONTROL DE TAREAS LIVE*',
            '',
            '● .rich --send  ╵ Inicia la tarea progresiva en bucle',
            '● .rich --stop  ╵ Detiene la tarea y borra el mensaje',
            '',
            '_HachikoBot Task Engine_',
        ].join('\n')

        return m.reply(helpText)
    },
}
