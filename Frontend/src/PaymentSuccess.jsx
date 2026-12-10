import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';


export default function PaymentSuccess() {
const [tenantId, setTenantId] = useState(null);
const [loading, setLoading] = useState(true);
const [paymentStatus, setPaymentStatus] = useState('pending');
const [amountPaid, setAmountPaid] = useState(0);


const [searchParams] = useSearchParams();
const navigate = useNavigate();


useEffect(() => {
const id = searchParams.get('tenantId');
if (!id) {
navigate('/');
return;
}
setTenantId(id);


async function fetchPaymentStatus() {
try {
const res = await fetch(`http://localhost:4242/tenant-payment-status?tenantId=${id}`);
const data = await res.json();
if (data.paid) {
setPaymentStatus('success');
setAmountPaid(data.amount);
} else {
setPaymentStatus('failed');
}
} catch (err) {
console.error(err);
setPaymentStatus('failed');
} finally {
setLoading(false);
}
}


fetchPaymentStatus();
}, [searchParams, navigate]);


if (loading) return <div className="p-8 text-center">Checking payment status...</div>;


return (
<div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-8">
{paymentStatus === 'success' ? (
<div className="rounded-2xl border bg-white p-8 shadow-lg text-center w-full max-w-md">
<h1 className="text-2xl font-bold text-emerald-600 mb-4">Payment Successful!</h1>
<p className="text-gray-700 mb-2">Thank you for your payment.</p>
<p className="font-semibold mb-4">Amount Paid: ${amountPaid}</p>
<button onClick={() => navigate('/')} className="rounded-xl bg-gray-900 text-white px-4 py-2 w-full">Return Home</button>
</div>
) : (
<div className="rounded-2xl border bg-white p-8 shadow-lg text-center w-full max-w-md">
<h1 className="text-2xl font-bold text-rose-600 mb-4">Payment Failed</h1>
<p className="text-gray-700 mb-2">Something went wrong. Please try again.</p>
<button onClick={() => navigate('/')} className="mt-4 rounded-xl bg-gray-900 text-white px-4 py-2 w-full">Return Home</button>
</div>
)}
</div>
);
}