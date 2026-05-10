import { useState, useEffect } from 'react';
import { collection, addDoc, updateDoc, getDocs, onSnapshot, query, where, doc, getDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Plus, CheckCircle, Receipt, Clock, Calculator } from 'lucide-react';
import { Bill, Room, Tenant, Settings } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firestoreUtils';

export function BillList() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  
  const [viewDate, setViewDate] = useState({
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear()
  });

  const [isGenerateOpen, setIsGenerateOpen] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [meterReading, setMeterReading] = useState({
    electricity: 0,
    water: 0
  });

  useEffect(() => {
    async function fetchData() {
        try {
            const settingsSnap = await getDoc(doc(db, 'settings', 'global'));
            if (settingsSnap.exists()) setSettings(settingsSnap.data() as Settings);

            const roomsSnap = await getDocs(collection(db, 'rooms'));
            setRooms(roomsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Room)));

            const tenantsSnap = await getDocs(query(collection(db, 'tenants'), where('status', '==', 'Active')));
            setTenants(tenantsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Tenant)));
        } catch (error) {
            handleFirestoreError(error, OperationType.GET, 'initial_data');
        }
    }
    fetchData();

    const unsubscribe = onSnapshot(
      query(collection(db, 'bills'), where('month', '==', viewDate.month), where('year', '==', viewDate.year)),
      (snap) => {
        setBills(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Bill)));
      }
    );
    return unsubscribe;
  }, [viewDate]);

  const generateBill = async () => {
    if (!selectedRoomId || !settings) return;
    const room = rooms.find(r => r.id === selectedRoomId);
    const tenant = tenants.find(t => t.roomId === selectedRoomId);
    if (!room || !tenant) {
        alert("No active tenant in this room!");
        return;
    }

    try {
        // Find previous bill for meter readings
        const prevMonth = viewDate.month === 1 ? 12 : viewDate.month - 1;
        const prevYear = viewDate.month === 1 ? viewDate.year - 1 : viewDate.year;
        const prevBillQuery = query(
            collection(db, 'bills'), 
            where('roomId', '==', selectedRoomId), 
            where('month', '==', prevMonth),
            where('year', '==', prevYear)
        );
        const prevBillSnap = await getDocs(prevBillQuery);
        let electricityPrev = 0;
        let waterPrev = 0;
        
        if (!prevBillSnap.empty) {
            const prevData = prevBillSnap.docs[0].data();
            electricityPrev = prevData.electricityCurrent;
            waterPrev = prevData.waterCurrent;
        }

        const electricityUnits = Math.max(0, meterReading.electricity - electricityPrev);
        const waterUnits = Math.max(0, meterReading.water - waterPrev);
        
        const electricityAmount = electricityUnits * settings.electricityRate;
        const waterAmount = Math.max(settings.baseWaterFee, waterUnits * settings.waterRate);

        const totalAmount = room.rentAmount + electricityAmount + waterAmount;

        const newBill: Partial<Bill> = {
            roomId: selectedRoomId,
            tenantId: tenant.id,
            month: viewDate.month,
            year: viewDate.year,
            rentAmount: room.rentAmount,
            electricityCurrent: meterReading.electricity,
            electricityPrevious: electricityPrev,
            waterCurrent: meterReading.water,
            waterPrevious: waterPrev,
            electricityRate: settings.electricityRate,
            waterRate: settings.waterRate,
            baseWaterFee: settings.baseWaterFee,
            totalAmount,
            status: 'Unpaid',
            createdAt: serverTimestamp()
        };

        await addDoc(collection(db, 'bills'), newBill);
        setIsGenerateOpen(false);
        setSelectedRoomId('');
        setMeterReading({ electricity: 0, water: 0 });
    } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'bills');
    }
  };

  const markAsPaid = async (billId: string) => {
    try {
        await updateDoc(doc(db, 'bills', billId), {
            status: 'Paid',
            paidAt: serverTimestamp()
        });
    } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'bills');
    }
  };

  const getRoomName = (id: string) => rooms.find(r => r.id === id)?.roomNumber || '...';
  const getTenantName = (id: string) => tenants.find(t => t.id === id)?.name || '...';

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1">
          <h3 className="font-serif text-2xl font-medium">Monthly Billing</h3>
          <p className="text-sm text-gray-500 italic">Generate and track utility bills for your residents</p>
        </div>
        
        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="flex items-center gap-2 bg-white rounded-full px-4 py-1 border shadow-sm">
            <Select value={viewDate.month.toString()} onValueChange={v => setViewDate({...viewDate, month: Number(v)})}>
                <SelectTrigger className="border-none bg-transparent w-[120px] font-serif italic h-8">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {Array.from({length: 12}).map((_, i) => (
                        <SelectItem key={i+1} value={(i+1).toString()}>{new Date(0, i).toLocaleString('default', {month: 'long'})}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <Select value={viewDate.year.toString()} onValueChange={v => setViewDate({...viewDate, year: Number(v)})}>
                <SelectTrigger className="border-none bg-transparent w-[100px] h-8">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {[2024, 2025, 2026].map(y => (
                        <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
          </div>

          <Dialog open={isGenerateOpen} onOpenChange={setIsGenerateOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[#5A5A40] rounded-full hover:bg-[#4a4a34]">
                <Plus className="mr-2 h-4 w-4" /> New Bill
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md bg-[#F5F5F0]">
              <DialogHeader>
                <DialogTitle className="font-serif text-2xl">Generate Bill</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <label className="text-xs font-medium uppercase tracking-wider text-gray-500">Select Room</label>
                  <Select value={selectedRoomId} onValueChange={setSelectedRoomId}>
                    <SelectTrigger className="bg-white border-[#5A5A40]/10">
                      <SelectValue placeholder="Select occupied room" />
                    </SelectTrigger>
                    <SelectContent>
                      {rooms.filter(r => r.status === 'Occupied').map(r => (
                        <SelectItem key={r.id} value={r.id}>Room {r.roomNumber}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-medium uppercase tracking-wider text-gray-500">Electricity Meter</label>
                    <Input 
                      type="number"
                      value={meterReading.electricity}
                      onChange={e => setMeterReading({...meterReading, electricity: Number(e.target.value)})}
                      className="bg-white border-[#5A5A40]/10"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium uppercase tracking-wider text-gray-500">Water Meter</label>
                    <Input 
                      type="number"
                      value={meterReading.water}
                      onChange={e => setMeterReading({...meterReading, water: Number(e.target.value)})}
                      className="bg-white border-[#5A5A40]/10"
                    />
                  </div>
                </div>
                {!settings && (
                   <p className="text-xs text-red-500 italic text-center">Please configure rates in Settings first.</p>
                )}
                <Button onClick={generateBill} disabled={!selectedRoomId || !settings} className="w-full bg-[#5A5A40] hover:bg-[#4a4a34] mt-2">
                  Generate
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border-none overflow-hidden">
        <Table>
          <TableHeader className="bg-gray-50">
            <TableRow>
              <TableHead className="font-serif italic text-center">Room</TableHead>
              <TableHead className="font-serif italic">Tenant</TableHead>
              <TableHead className="font-serif italic text-right">Rent</TableHead>
              <TableHead className="font-serif italic text-right">Electric</TableHead>
              <TableHead className="font-serif italic text-right">Water</TableHead>
              <TableHead className="font-serif italic text-right">Total</TableHead>
              <TableHead className="font-serif italic text-center">Status</TableHead>
              <TableHead className="text-right"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {bills.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-12 text-gray-400 font-serif italic">
                  No bills found for this period.
                </TableCell>
              </TableRow>
            ) : (
              bills.map((bill) => {
                const electricityAmount = (bill.electricityCurrent - bill.electricityPrevious) * bill.electricityRate;
                const waterAmount = Math.max(bill.baseWaterFee, (bill.waterCurrent - bill.waterPrevious) * bill.waterRate);

                return (
                  <TableRow key={bill.id} className="hover:bg-gray-50/50 transition-colors">
                    <TableCell className="text-center font-bold">Room {getRoomName(bill.roomId)}</TableCell>
                    <TableCell>{getTenantName(bill.tenantId)}</TableCell>
                    <TableCell className="text-right">฿{bill.rentAmount.toLocaleString()}</TableCell>
                    <TableCell className="text-right">฿{electricityAmount.toLocaleString()}</TableCell>
                    <TableCell className="text-right">฿{waterAmount.toLocaleString()}</TableCell>
                    <TableCell className="text-right font-bold text-lg">฿{bill.totalAmount.toLocaleString()}</TableCell>
                    <TableCell className="text-center">
                      {bill.status === 'Paid' ? (
                        <Badge className="bg-green-100 text-green-700 border-green-200">
                          <CheckCircle className="mr-1 h-3 w-3" /> Paid
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                          <Clock className="mr-1 h-3 w-3" /> Unpaid
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {bill.status === 'Unpaid' && (
                        <Button 
                          onClick={() => markAsPaid(bill.id)}
                          size="sm"
                          className="bg-[#5A5A40] text-xs h-8 px-3 rounded-full"
                        >
                          Mark Paid
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
