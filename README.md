# Néctar: Reencuentro en Quito · compra de entradas

Proyecto académico de Interacción Humano Computadora (ISWZ1202, UDLA), Grupo 6: Juan Jácome, Josua Erazo y Galo Zambrano.
No es el sitio oficial de Grupo Néctar. El concierto, las zonas y los precios son inventados.

Es la primera etapa de desarrollo de la versión ganadora del test A/B: solo el flujo de compra de entradas,
hecho a partir del prototipo de Figma, con lo que el prototipo no podía simular bien:

- temporizador de reserva de 8 minutos que corre de verdad y sigue aunque se recargue la página;
- validación de datos mientras se escribe (nombre, correo y tarjeta);
- pedido que se guarda en el navegador y disponibilidad que baja después de cada compra.

## Cómo verlo

Publicado en https://nectar-gira-quito.vercel.app/


- Versión ganadora (lista): `index.html`
- Versión A (mapa): `index.html?v=a` · Versión B (lista): `index.html?v=b`
- Reserva corta para mostrar el error de tiempo agotado: `index.html?reserva=30`
- Empezar de cero: `index.html?reiniciar=1`

Para provocar el pago fallido, elige «Usar otra tarjeta» y escribe una tarjeta de prueba, por ejemplo `4000 0000 0000 0002`.
Todos los pagos son simulados.

Hecho con HTML, CSS y JavaScript, sin librerías. Se apoyó en Claude (Anthropic) para ensamblar el código desde las pantallas de Figma.
