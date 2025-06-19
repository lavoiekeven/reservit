import React from "react";
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Typography,
    IconButton,
    Grid,
    Button,
    Card,
    CardMedia,
    CardContent,
    Box
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { Resource } from "../../../types/Resource";
import { formatPrice } from "../../../helpers/ResourceConverter";
import i18next from "i18next";
import { ReservationAvailableResource } from "../../../types/Reservation";
import SafeImageZoom from "../../SafeImageZoom";
import Markdown from "react-markdown";

type PublicProductDescriptionDialogProps = {
    onClose: () => void;
    onReserve?: (resource: ReservationAvailableResource) => void;
    resource: any;
};

const PublicProductDescriptionDialog = (props: PublicProductDescriptionDialogProps) => {

    const handleReserve = () => {
        if (typeof props.onReserve === 'function') {
            props.onReserve(props.resource);
        }
    }

    return (
        <Dialog open={props.resource ? true : false} onClose={props.onClose} maxWidth="md" fullWidth>
            <DialogTitle sx={{ m: 0, p: 2 }}>
                {props.resource?.name}
                <IconButton
                    aria-label="close"
                    onClick={props.onClose}
                    sx={{
                        position: "absolute",
                        right: 8,
                        top: 8,
                        color: (theme) => theme.palette.grey[500]
                    }}
                >
                    <CloseIcon />
                </IconButton>
            </DialogTitle>

            <DialogContent dividers>
                <Markdown>{props.resource?.product_description}</Markdown>
                <Typography variant="caption" sx={{ mt: 2 }}>
                    {formatPrice(props.resource?.unitPrice) + i18next.t('PublicReservation.pricePerDay')}
                </Typography>

                {props.resource?.image_uids && (
                    <Grid container spacing={2} sx={{ mt: 2 }}>
                        {props.resource?.image_uids.map((imageUid: string, index: number) => (
                            <Grid item xs={12} sm={6} md={4} key={index}>
                                <Card>
                                    <SafeImageZoom src={'/api/images/' + imageUid} />
                                </Card>
                            </Grid>
                        ))}
                    </Grid>
                )}
            </DialogContent>

            <DialogActions>
                <Button onClick={props.onClose} color="primary" >
                    {i18next.t('Buttons.close')}
                </Button>

                <div style={{ flexGrow: 1 }} />
                {typeof props.onReserve === 'function' &&
                    <Button onClick={handleReserve} color="primary" variant="contained">
                        {i18next.t('Buttons.reserve')}
                    </Button>
                }

            </DialogActions>
        </Dialog>
    );
};

export default PublicProductDescriptionDialog;