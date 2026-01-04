import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { Appearance, loadStripe, StripeExpressCheckoutElementConfirmEvent, StripeExpressCheckoutElementOptions, StripePaymentElementOptions } from "@stripe/stripe-js";
import { useState, useEffect } from "react";
import { ReservationSession, Customer } from "../../../types/Reservation";
import request from '../../../helpers/myAxios';
import { Box, Button } from "@mui/material";
import { Trans } from "react-i18next";
import i18next from "i18next";
import InvoiceDetails from "../../InvoiceDetails";

const CheckoutForm = (props: StripeCheckoutFormProps) => {
    const [message, setMessage] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const stripe = useStripe();
    const elements = useElements();

    const redirectUrl = window.location.origin + "/completed?reservation_session_id=" + props.reservationSession?.id;

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!stripe || !elements) {
            // Stripe.js hasn't yet loaded.
            // Make sure to disable form submission until Stripe.js has loaded.
            return;
        }

        setIsLoading(true);

        const { error } = await stripe.confirmPayment({
            elements,
            confirmParams: {
                // Make sure to change this to your payment completion page
                return_url: redirectUrl,
            },
        });

        // This point will only be reached if there is an immediate error when
        // confirming the payment. Otherwise, your customer will be redirected to
        // your `return_url`. For some payment methods like iDEAL, your customer will
        // be redirected to an intermediate site first to authorize the payment, then
        // redirected to the `return_url`.
        if (error?.type === "card_error" || error?.type === "validation_error")
            setMessage(error.message!);
        else
            setMessage("An unexpected error occurred.");

        setIsLoading(false);
    };

    const paymentElementOptions: StripePaymentElementOptions = {
        layout: "tabs"
    }

    const appearance: Appearance = {
        theme: 'flat',
    };
    // Enable the skeleton loader UI for optimal loading.
    const loader = 'auto';

    return (
        <form id="payment-form" onSubmit={handleSubmit}>

            <PaymentElement id="payment-element" options={paymentElementOptions} />
            <Button type="submit" disabled={isLoading || !stripe || !elements} loading={isLoading} variant="contained" color="primary" sx={{ mt: 2, mb: 2, width: '100%' }}>
                {i18next.t('Buttons.pay')}
            </Button>
            {/* Show any error or success messages */}
            {message && <div id="payment-message">{message}</div>}
        </form >
    )
}

export interface StripeCheckoutFormProps {
    reservationSession: ReservationSession | null,
    customer: Customer | null
}

const StripeCheckoutForm = (props: StripeCheckoutFormProps) => {
    const [stripePromise, setStripePromise] = useState<any>(null);
    const [clientSecret, setClientSecret] = useState<any>(null);

    useEffect(() => {
        request().get('/api/stripe/public_key').then((res) => {
            setStripePromise(loadStripe(res.data.publicKey));
        }).catch((err) => {
            throw err;
        });

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    useEffect(() => {
        request().post('/api/stripe/create-payment-intent', { reservationSessionId: props.reservationSession?.id, customer: props.customer }).then((res) => {
            setClientSecret(res.data.clientSecret);
        }).catch((err) => {
            throw err;
        });

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props.reservationSession])

    if (!props.customer || clientSecret === null || stripePromise === null)
        return null;

    const appearance: Appearance = {
        theme: 'stripe',
    };
    // Enable the skeleton loader UI for optimal loading.
    const loader = 'auto';

    return (
        <div id="checkout">
            <Box sx={{ border: 1, p: 1, m: 0, borderRadius: 1, borderColor: 'grey.400', mb: 2 }}>
                <InvoiceDetails canEdit={false} invoice={props.reservationSession?.invoice} previewMode={false} />
            </Box>
            <Elements stripe={stripePromise} options={{ clientSecret, appearance, loader }}>
                <CheckoutForm reservationSession={props.reservationSession} customer={props.customer} />
            </Elements>
        </div>
    )
}

export default StripeCheckoutForm;