import { Grid2, Box } from "@mui/material";
import { useState, useEffect } from "react";
import { PaymentForm, CreditCard } from "react-square-web-payments-sdk";
import { ReservationSession, Customer } from "../../../types/Reservation";
import InvoiceDetails from "../../InvoiceDetails";
import request from '../../../helpers/myAxios';

export interface SquareCheckoutFormProps {
    reservationSession: ReservationSession | null,
    customer: Customer | null
}

const SquareCheckoutForm = (props: SquareCheckoutFormProps) => {

    const [squareInfo, setSquareInfo] = useState<any>(null);

    useEffect(() => {
        request().get('/api/square/public').then((res) => {
            setSquareInfo(res.data);
        }).catch((err) => {
            throw err;
        });

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (!squareInfo?.applicationId || !squareInfo?.locationId)
        return null;

    return <Grid2 size={{ xs: 12 }} sx={{ p: 1, m: 0, }}>
        <Box sx={{ border: 1, p: 1, m: 0, borderRadius: 1, borderColor: 'grey.400', mb: 2 }}>
            <InvoiceDetails canEdit={false} invoice={props.reservationSession?.invoice} previewMode={false} />
        </Box>
        {squareInfo !== 'error' && squareInfo !== 'processed' &&
            <PaymentForm
                applicationId={squareInfo?.applicationId}
                cardTokenizeResponseReceived={async (squareToken, squareVerifiedBuyer) => {

                    return request().post('/api/public/pay', {
                        reservationSessionId: props.reservationSession?.id, customer: props.customer, squareToken, squareVerifiedBuyer
                    }).then((res) => {
                        setSquareInfo('processed');

                        const redirectUrl = window.location.origin + "/completed?reservation_session_id=" + props.reservationSession?.id;
                        window.location.href = redirectUrl;


                    }).catch((err) => {
                        setSquareInfo('error');
                        throw err;
                    }).finally(() => {
                    });
                }}
                locationId={squareInfo?.locationId}>
                <CreditCard buttonProps={{
                    css: {
                        backgroundColor: '#1976d2',
                        color: '#fff',
                        fontSize: '16px',
                        borderRadius: '6px',
                        padding: '12px',
                    },
                }} />
            </PaymentForm>
        }
    </Grid2>
}

export default SquareCheckoutForm;