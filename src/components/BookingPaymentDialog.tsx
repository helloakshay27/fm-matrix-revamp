import React, { useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bookingId: string | number;
  /** Called after a successful payment so the page can refresh */
  onSuccess?: () => void;
}

/**
 * Payment capture for a facility booking.
 * POST /pms/admin/facility_bookings/:id/payment
 * (same endpoint + payload as the Club Management amenity booking details page)
 */
export const BookingPaymentDialog: React.FC<Props> = ({
  open,
  onOpenChange,
  bookingId,
  onSuccess,
}) => {
  const baseUrl = localStorage.getItem("baseUrl");
  const token = localStorage.getItem("token");

  const [paymentMode, setPaymentMode] = useState("online");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [loading, setLoading] = useState(false);

  const handleOpenChange = (next: boolean) => {
    onOpenChange(next);
    if (!next) setTransactionId("");
  };

  const handlePayment = async () => {
    if (!bookingId) return;
    setLoading(true);
    try {
      await axios.post(
        `https://${baseUrl}/pms/admin/facility_bookings/${bookingId}/payment.json`,
        {
          lock_payment: {
            payment_mode: paymentMode,
            payment_method: paymentMethod,
            pg_transaction_id: transactionId,
          },
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );
      toast.success("Payment request sent successfully!");
      handleOpenChange(false);
      onSuccess?.();
    } catch (error) {
      toast.error("Failed to send payment request");
      console.error("Payment error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[520px] w-[95vw] bg-white">
        <DialogHeader>
          <DialogTitle>Make Payment</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 px-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="payment_mode">Payment Mode</Label>
              <Select
                value={paymentMode}
                onValueChange={(v) => {
                  setPaymentMode(v);
                  setPaymentMethod("");
                }}
                disabled={loading}
              >
                <SelectTrigger className="w-full mt-1" id="payment_mode">
                  <SelectValue placeholder="Select Payment Mode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="online">Online</SelectItem>
                  <SelectItem value="offline">Offline</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="payment_method">Payment Method</Label>
              <Select
                value={paymentMethod}
                onValueChange={setPaymentMethod}
                disabled={loading}
              >
                <SelectTrigger className="w-full mt-1" id="payment_method">
                  <SelectValue placeholder="Select Payment Method" />
                </SelectTrigger>
                <SelectContent>
                  {paymentMode === "online" ? (
                    <>
                      <SelectItem value="upi">UPI</SelectItem>
                      <SelectItem value="card">Card</SelectItem>
                      <SelectItem value="cash">Cash</SelectItem>
                      <SelectItem value="netbanking">Net Banking</SelectItem>
                    </>
                  ) : (
                    <SelectItem value="offline">Offline</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="transaction_id">Transaction ID</Label>
            <Input
              id="transaction_id"
              type="text"
              placeholder="Enter transaction ID"
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              disabled={loading}
              className="w-full mt-1"
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handlePayment}
            disabled={loading}
            className="bg-brand hover:bg-brand-hover text-white"
          >
            {loading ? "Processing..." : "Submit Payment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default BookingPaymentDialog;
