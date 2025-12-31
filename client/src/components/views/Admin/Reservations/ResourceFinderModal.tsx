import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import CloseIcon from '@mui/icons-material/Close';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import { Box, Dialog, DialogContent, DialogTitle, Grid2 as Grid, IconButton, Typography } from '@mui/material';
import i18next from 'i18next';
import moment from 'moment';
import { useEffect, useState } from 'react';
import request from '../../../../helpers/myAxios';
import { formatPrice, resourceToCampfield } from '../../../../helpers/Tools';
import { PricingModel } from '../../../../types/PricingModel';
import { Reservation } from '../../../../types/Reservation';
import { Resource, ResourceType } from '../../../../types/Resource';
import { ScheduleAvailability } from '../../../../types/ScheduleAvailability';
import { useNotify } from '../../../hooks/NotifyProvider';
import { useConfirm } from '../../../modals/ConfirmModal';
import { getElectricityIcon, getSewersIcon, getWaterIcon } from '../../Public/CampField/CampFieldServiceIcon';


export interface Props {
    open?: boolean,
    startDate?: Date | string,
    duration?: number,
    onSelect?: (resource: Resource, pricingModel: PricingModel | null) => void,
    onAbort?: () => void,
    resourceType: ResourceType | null
}

interface SearchResourceResult {
    resources: Resource[],
    scheduleAvailabilities: ScheduleAvailability[],
    pricingModels: PricingModel[],
    reservations: Reservation[]

};

type Availability = 'reserved' | 'free' | 'not_active';

const ResourceFinderModal = (props: Props) => {
    const notify = useNotify();
    const confirm = useConfirm();

    const [data, setData] = useState<SearchResourceResult | null>(null);

    useEffect(() => {

        if (props.open) {
            const params: any = {
                schedule_start_date: props.startDate,
                duration: props.duration,
                resource_type_id: props.resourceType?.id
            }

            request().get('/api/resource/search', { params }).then((res) => {
                setData(res.data);
            }).catch((err) => {
                notify.error(err.message);
            });
        }

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props.open])

    const handleClear = () => {
        setData(null);
    }

    const handleAbort = () => {
        if (props.onAbort)
            props.onAbort();
        handleClear();
    }

    const handleSelect = (resource: Resource, pricingModel: PricingModel | null, availability: Availability) => {
        if (availability === 'reserved') {
            confirm({
                description: i18next.t('ResourceFinderModal.msgAlreadyReserved'),
                confirmationText: i18next.t('Buttons.yes'),
                cancellationText: i18next.t('Buttons.no')
            }).then(() => {
                if (props.onSelect)
                    props.onSelect(resource, pricingModel);
                handleClear();
            })
        }
        else if (availability === 'not_active') {
            confirm({
                description: i18next.t('ResourceFinderModal.msgNotActive'),
                confirmationText: i18next.t('Buttons.yes'),
                cancellationText: i18next.t('Buttons.no')
            }).then(() => {
                if (props.onSelect)
                    props.onSelect(resource, pricingModel);
                handleClear();
            })
        }
        else {
            if (props.onSelect)
                props.onSelect(resource, pricingModel);
            handleClear();
        }


    }

    const results = data?.resources.sort((a, b) => a.name.localeCompare(b.name)).map(resource => {
        let bgColor: string = '#fcf3cf';

        let available: Availability = 'not_active';
        let pricingModel: PricingModel | null = null;
        for (const scheduleAvailability of data.scheduleAvailabilities) {
            if (scheduleAvailability.resource_id === resource.id) {
                available = 'free';
                pricingModel = data.pricingModels.find(item => item.id === scheduleAvailability.pricing_model_id) ?? null;
                bgColor = '#d5f5e3'
            }
        }

        if (!pricingModel) {
            const pmFound = data.pricingModels.find(pm => pm.id && resource.pricing_model_ids.includes(pm.id) &&
                moment(pm.start_date) <= moment(props.startDate) && moment(pm.end_date) >= moment(props.startDate));
            if (pmFound)
                pricingModel = pmFound;
        }

        const reservation = data.reservations.find(reservation => reservation.resource_id === resource.id);
        if (reservation) {
            available = 'reserved';
            bgColor = '#f5b7b1';
        }

        const campField = resourceToCampfield(resource, props.resourceType, pricingModel);
        if (campField) {
            return <Box key={campField.id} sx={{ width: "100%", border: 2, p: 0.5, borderRadius: 1, display: 'flex', backgroundColor: bgColor }}>
                <Typography display={'inline-flex'} variant='subtitle1' sx={{ mt: '2px', minWidth: "100px" }}>{campField.name}</Typography>
                {getElectricityIcon(campField)}
                {getWaterIcon(campField)}
                {getSewersIcon(campField)}
                <Typography display={'inline-flex'} variant='subtitle2' sx={{ mt: '4px', ml: 1, mr: 1 }}>{campField.description}</Typography>
                <Box sx={{ textAlign: 'right', flexGrow: 1 }}>
                    <Typography display={'inline-flex'} variant='subtitle1' sx={{ mt: '2px', pr: 1, }}>{pricingModel?.name}</Typography>
                    <Typography display={'inline-flex'} variant='subtitle1' sx={{ mt: '2px', pr: 1 }}>{formatPrice(campField.unitPrice) + i18next.t('PublicReservation.pricePerDay')}</Typography>
                    {available === 'free' && <IconButton sx={{ borderRadius: 1, border: 1 }} size='small' onClick={() => handleSelect(campField, pricingModel, available)}><EventAvailableIcon /></IconButton>}
                    {available === 'not_active' && <IconButton sx={{ borderRadius: 1, border: 1 }} size='small' onClick={() => handleSelect(campField, pricingModel, available)}><CalendarTodayIcon /></IconButton>}
                    {available === 'reserved' && <IconButton sx={{ borderRadius: 1, border: 1 }} size='small' onClick={() => handleSelect(campField, pricingModel, available)}><EventBusyIcon /></IconButton>}
                </Box>
            </Box>
        }
        else {
            return <Box key={resource.id} sx={{ width: "100%", border: 1, p: 0.5, borderRadius: 1, display: 'flex', backgroundColor: bgColor }}>
                <Typography display={'inline-flex'} variant='subtitle1' sx={{ mt: '2px', minWidth: "200px" }}>{resource.name}</Typography>
                <Typography display={'inline-flex'} variant='subtitle2' sx={{ mt: '4px', ml: 1, mr: 1 }}>{resource.description}</Typography>
                <Box sx={{ textAlign: 'right', flexGrow: 1 }}>
                    {available === 'free' && <IconButton sx={{ borderRadius: 1, border: 1 }} size='small' onClick={() => handleSelect(resource, pricingModel, available)}><EventAvailableIcon /></IconButton>}
                    {available === 'not_active' && <IconButton sx={{ borderRadius: 1, border: 1 }} size='small' onClick={() => handleSelect(resource, pricingModel, available)}><CalendarTodayIcon /></IconButton>}
                    {available === 'reserved' && <IconButton sx={{ borderRadius: 1, border: 1 }} size='small' onClick={() => handleSelect(resource, pricingModel, available)}><EventBusyIcon /></IconButton>}
                </Box>
            </Box>
        }

    });

    let title = i18next.t('ResourceFinderModal.title');
    if (props.resourceType)
        title += ' (' + props.resourceType.name + ')';

    return (
        <Dialog open={props.open ? true : false} fullWidth maxWidth='md'>
            <DialogTitle id="form-dialog-title">{title} <IconButton
                aria-label="close"
                onClick={handleAbort}
                sx={{
                    position: 'absolute',
                    right: 8,
                    top: 8,
                    color: (theme) => theme.palette.grey[500],
                }}
            >
                <CloseIcon />
            </IconButton></DialogTitle>
            <DialogContent>
                <Grid container spacing={1} >
                    {results}
                </Grid>
            </DialogContent>
        </Dialog >
    )

}

export default ResourceFinderModal
