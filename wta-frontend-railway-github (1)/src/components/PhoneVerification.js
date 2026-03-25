import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { toast } from 'sonner';
import { Phone, Shield, CheckCircle, AlertCircle } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const PhoneVerification = ({ isOpen, onClose, onVerified }) => {
  const { user, refreshUser } = useAuth();
  const [step, setStep] = useState('phone'); // 'phone' or 'otp'
  const [phoneNumber, setPhoneNumber] = useState(user?.phone_number || '');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [mockOtp, setMockOtp] = useState('');

  const handleSendOtp = async () => {
    if (!phoneNumber || phoneNumber.length < 10) {
      toast.error('Please enter a valid phone number');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API}/auth/send-otp`, {
        phone_number: phoneNumber
      });
      
      // Show mock OTP for testing
      if (response.data.mock_otp) {
        setMockOtp(response.data.mock_otp);
        toast.success(`OTP sent! (Test OTP: ${response.data.mock_otp})`);
      } else {
        toast.success('OTP sent to your phone!');
      }
      
      setStep('otp');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otp || otp.length !== 6) {
      toast.error('Please enter a 6-digit OTP');
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API}/auth/verify-otp`, {
        phone_number: phoneNumber,
        otp: otp
      });
      
      toast.success('Phone number verified successfully!');
      await refreshUser();
      onVerified?.();
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setStep('phone');
    setOtp('');
    setMockOtp('');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md bg-card">
        <DialogHeader>
          <DialogTitle className="font-unbounded flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            Verify Phone Number
          </DialogTitle>
          <DialogDescription>
            {step === 'phone' 
              ? 'Enter your phone number to receive a verification code'
              : 'Enter the 6-digit code sent to your phone'
            }
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {step === 'phone' ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+1 234 567 8900"
                    className="pl-10"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    data-testid="phone-input"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Include country code (e.g., +1 for US)
                </p>
              </div>

              <Button
                className="w-full glow-primary"
                onClick={handleSendOtp}
                disabled={loading}
                data-testid="send-otp-btn"
              >
                {loading ? 'Sending...' : 'Send Verification Code'}
              </Button>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="otp">Verification Code</Label>
                <Input
                  id="otp"
                  type="text"
                  placeholder="123456"
                  maxLength={6}
                  className="text-center text-2xl tracking-widest"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  data-testid="otp-input"
                />
                <p className="text-xs text-muted-foreground text-center">
                  Sent to {phoneNumber}
                </p>
              </div>

              {/* Mock OTP Display for Testing */}
              {mockOtp && (
                <div className="p-3 rounded-lg bg-yellow-500/20 border border-yellow-500/30">
                  <div className="flex items-center gap-2 text-yellow-500 text-sm">
                    <AlertCircle className="w-4 h-4" />
                    <span>Test Mode - Your OTP is: <strong>{mockOtp}</strong></span>
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setStep('phone')}
                >
                  Change Number
                </Button>
                <Button
                  className="flex-1 glow-primary"
                  onClick={handleVerifyOtp}
                  disabled={loading}
                  data-testid="verify-otp-btn"
                >
                  {loading ? 'Verifying...' : 'Verify'}
                </Button>
              </div>

              <Button
                variant="ghost"
                className="w-full text-sm"
                onClick={handleSendOtp}
                disabled={loading}
              >
                Resend Code
              </Button>
            </>
          )}
        </div>

        {/* Info */}
        <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
          <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-muted-foreground">
            <p>Phone verification is required to:</p>
            <ul className="list-disc list-inside mt-1">
              <li>Vote in battles and competitions</li>
              <li>Ensure fair voting (1 vote per person)</li>
            </ul>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PhoneVerification;
