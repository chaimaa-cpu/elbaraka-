if (location.protocol !== 'file:') {
  fetch('/api/invoices', { cache: 'no-store' })
    .then(response => response.ok ? response.json() : [])
    .then(serverInvoices => {
      if (!Array.isArray(serverInvoices) || !serverInvoices.length) return;
      let changed = false;
      for (const invoice of serverInvoices) {
        const index = state.invoices.findIndex(item => item.orderId === invoice.orderId);
        if (index >= 0) state.invoices[index] = Object.freeze(invoice);
        else state.invoices.push(Object.freeze(invoice));
        const order = state.orders.find(item => item.id === invoice.orderId);
        if (order) Object.assign(order, {
          status: 'Livrée', deliveryDate: invoice.date, payment: invoice.payment,
          paid: invoice.paid, amountReceived: invoice.amountReceived || 0
        });
        changed = true;
      }
      if (changed) { persist(); render(); }
    })
    .catch(() => {});
}
