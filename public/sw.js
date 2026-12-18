/* The notification worker: no push and no cache, only the click handler for
   notifications shown through ServiceWorkerRegistration.showNotification
   (the path Chrome Android needs; the desktop constructor also works). */
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const href = (event.notification.data && event.notification.data.href) || "/crm/actions";
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of windows) {
        if ("focus" in client) {
          await client.focus();
          if ("navigate" in client) await client.navigate(href);
          return;
        }
      }
      if (self.clients.openWindow) await self.clients.openWindow(href);
    })(),
  );
});
