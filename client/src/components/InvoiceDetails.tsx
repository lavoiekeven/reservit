import { Delete } from "@mui/icons-material";
import EditIcon from '@mui/icons-material/Edit';
import { Box, Divider, IconButton, Link, List, ListItem, Stack, Typography } from "@mui/material";
import i18next from "i18next";
import { numberToPriceString } from "../helpers/Tools";
import { Invoice, LineItem } from "../types/Reservation";

export interface InvoiceDetailsProps {
    invoice?: Invoice;
    onRemoveLineItem?: (idx: number) => void;
    onEditLineItem?: (data: { idx: any, lineItem: LineItem }) => void;
    canEdit: boolean;
    previewMode?: boolean;
}

const InvoiceDetails = (props: InvoiceDetailsProps) => {
    const invoice = props.invoice;
    if (!invoice) return null;

    return (
        <List dense sx={{ width: '100%' }}>
            {invoice.line_items.map((item, idx) => {

                let desc = item.description;
                if (desc === "Day")
                    desc = i18next.t('PublicReservation.unitPrice');
                else if (desc === "Weekend")
                    desc = i18next.t('PublicReservation.weekendPrice');
                else if (desc === "Additional adults")
                    desc = i18next.t('PublicReservation.additionalAdultPrice');
                else if (desc === "Additional children")
                    desc = i18next.t('PublicReservation.additionalChildPrice');

                return <ListItem key={idx} disableGutters sx={{ px: 1 }}>

                    <Stack direction="row" spacing={0} sx={{ width: '100%', justifyContent: "flex-end", alignItems: "center" }}>
                        <Typography variant="caption"> {desc}</Typography>
                        <Box sx={{ flexGrow: 1 }} />
                        {item.quantity > 1 &&
                            <Typography variant="subtitle2" sx={{ pt: '2px' }}>
                                {" (" + item.quantity + " × " + numberToPriceString(item.unit_amount_excluding_tax) + ") "}
                            </Typography>
                        }
                        <Typography variant="body2" sx={{ pl: '2px', fontWeight: props.previewMode ? undefined : 'bold' }}>{numberToPriceString(item.amount_excluding_tax)}</Typography>
                        {props.canEdit && props.onRemoveLineItem &&
                            // eslint-disable-next-line @typescript-eslint/no-unused-expressions
                            <IconButton edge="end" size="small" onClick={() => { props.onRemoveLineItem ? props.onRemoveLineItem(idx) : null }}>
                                <Delete fontSize="small" />
                            </IconButton>}
                        {props.canEdit && props.onEditLineItem &&
                            // eslint-disable-next-line @typescript-eslint/no-unused-expressions
                            <IconButton edge="end" size="small" onClick={() => { props.onEditLineItem ? props.onEditLineItem({ idx, lineItem: item }) : null }}>
                                <EditIcon fontSize="small" />
                            </IconButton>}
                    </Stack>
                </ListItem>
            })}

            <Divider variant='middle' />

            <ListItem disableGutters sx={{ pl: 1, pr: props.canEdit ? '62px' : undefined }}>
                <Stack direction="row" spacing={0} sx={{ width: '100%', justifyContent: "flex-end", alignItems: "center" }}>
                    <Typography variant="caption" >
                        {i18next.t('ReservationEditorModal.subTotal')} :{" "}
                    </Typography>
                    <Box sx={{ flexGrow: 1 }} />
                    <Typography variant="body2" sx={{ fontWeight: props.previewMode ? 'bold' : undefined }}>
                        {numberToPriceString(invoice.total_excluding_tax)}
                    </Typography>
                </Stack>
            </ListItem>

            {!props.previewMode &&
                <ListItem disableGutters sx={{ pl: 1, pr: props.canEdit ? '62px' : undefined }}>
                    <Stack direction="row" spacing={0} sx={{ width: '100%', justifyContent: "flex-end", alignItems: "center" }}>
                        <Typography variant="caption">
                            {i18next.t('ReservationEditorModal.taxes')} :{" "}
                        </Typography>
                        <Box sx={{ flexGrow: 1 }} />
                        <Typography variant="body2">
                            {numberToPriceString(invoice.tax)}
                        </Typography>
                    </Stack>
                </ListItem>}
            {!props.previewMode &&
                <Divider />}
            {!props.previewMode &&
                <ListItem disableGutters sx={{ pl: 1, pr: props.canEdit ? '62px' : undefined }}>
                    <Stack direction="row" spacing={0} sx={{ width: '100%', justifyContent: "flex-end", alignItems: "center" }}>
                        <Typography variant="caption">{i18next.t('ReservationEditorModal.total')} :{" "}</Typography>
                        <Box sx={{ flexGrow: 1 }} />
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{numberToPriceString(invoice.total)}</Typography>
                    </Stack>
                </ListItem>}

            {props.canEdit && invoice.id && (
                <>
                    <Divider />
                    <ListItem>
                        <Link href={window.location.origin + "/invoice?invoiceId=" + invoice.id} target="_blank"> Facture : {invoice.short_id}</Link>
                    </ListItem>
                </>
            )}

        </List>
    );
};

export default InvoiceDetails;