export function notifyTomixel(message: string) {
  void window.desktop.notify(message).catch(error => console.warn('No se pudo enviar el aviso de Tomixel.', error));
}
