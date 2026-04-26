import Sidebar from '@/components/Sidebar';
import OrdersTable from '@/components/OrdersTable';
import AutoSendToggle from '@/components/AutoSendToggle';

export default function OrdersPage() {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 ml-[220px] p-8 space-y-6">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Orders</h1>
            <p className="text-slate-500 text-sm mt-1">Manage and send WhatsApp messages to confirmed orders</p>
          </div>
          <AutoSendToggle />
        </div>
        <OrdersTable />
      </main>
    </div>
  );
}
