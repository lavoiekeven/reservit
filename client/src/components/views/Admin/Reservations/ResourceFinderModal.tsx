import { Box, Button, Dialog, DialogContent, DialogTitle, Grid2 as Grid, IconButton, TextField, Typography } from '@mui/material';
import i18next from 'i18next';
import { useState } from 'react';
import request from '../../../../helpers/myAxios';

import moment from 'moment';
import { useEffect } from 'react';
import { Trans } from 'react-i18next';
import { PricingModel } from '../../../../types/PricingModel';
import { Data, DataModel, Resource, ResourceType } from '../../../../types/Resource';
import { useNotify } from '../../../Notify/NotifyProvider';

import CloseIcon from '@mui/icons-material/Close';
import { DatePicker } from '@mui/x-date-pickers';
import { makeResourceDatas } from '../../../../helpers/ResourceMaker';
import { DataPicker } from './DataPicker';
import React from 'react';
import { ScheduleAvailability } from '../../../../types/ScheduleAvailability';
import { lightGreen } from '@mui/material/colors';
import { resourceToCampfield } from '../../../../helpers/ResourceConverter';
import { getElectricityIcon, getSewersIcon, getWaterIcon } from '../../Public/CampFieldServiceIcon';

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
    pricingModels: PricingModel[]
};

const ResourceFinderModal = (props: Props) => {
    const notify = useNotify();

    const [data, setData] = useState<SearchResourceResult | null>(null);

    useEffect(() => {

        const filter: any = {
            schedule_start_date: props.startDate,
            duration: props.duration,
            resource_type_id: props.resourceType?.id
        }

        request().get('/api/resource/search', { ...filter }).then((res) => {
            setData(res.data);
        }).catch((err) => {
            notify.error(err.message);
        });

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

    const getDataModel = (uuid: string): DataModel => {
        if (props.resourceType) {
            const dataModel = props.resourceType.data_models.find(item => item.uuid === uuid);
            if (dataModel)
                return dataModel;
        }
        return { uuid: '', name: '', type: 'string' }
    }

    const handleSelect = (resource: Resource, pricingModel: PricingModel | null) => {
        if (props.onSelect)
            props.onSelect(resource, pricingModel);
        handleClear();
    }

    const results = data?.resources.map(resource => {
        let bgColor: string = 'lightRed';

        let available = false;
        let pricingModel: PricingModel | null = null;
        for (let scheduleAvailability of data.scheduleAvailabilities) {
            if (scheduleAvailability.resource_id === resource.id) {
                available = true;
                pricingModel = data.pricingModels.find(item => item.id === scheduleAvailability.pricing_model_id) ?? null;
                bgColor = 'lightGreen'
            }
        }

        let campField = resourceToCampfield(resource, props.resourceType, pricingModel);
        if (campField) {
            return <Box key={campField.id} sx={{ width: "100%", border: 1, p: 0.5, borderRadius: 1, display: 'flex' }}>
                <Typography display={'inline-flex'} variant='subtitle1' sx={{ mt: '2px', minWidth: "200px" }}>{campField.name}</Typography>
                {getElectricityIcon(campField)}
                {getWaterIcon(campField)}
                {getSewersIcon(campField)}
                <Typography display={'inline-flex'} variant='subtitle2' sx={{ mt: '4px', ml: 1, mr: 1 }}>{campField.description}</Typography>
                <Box sx={{ textAlign: 'right', flexGrow: 1 }}>
                    <Typography display={'inline-flex'} variant='subtitle1' sx={{ mt: '2px', pr: 1 }}>{campField.unitPrice + i18next.t('PublicReservation.pricePerDay')}</Typography>
                    {pricingModel && <Button variant='contained' size='small' onClick={() => handleSelect(campField, pricingModel)}><Trans i18nKey='Buttons.select' /></Button>}
                </Box>
            </Box>
        }
        else {
            return <Box key={resource.id} sx={{ width: "100%", border: 1, p: 0.5, borderRadius: 1, display: 'flex' }}>
                <Typography display={'inline-flex'} variant='subtitle1' sx={{ mt: '2px', minWidth: "200px" }}>{resource.name}</Typography>
                <Typography display={'inline-flex'} variant='subtitle2' sx={{ mt: '4px', ml: 1, mr: 1 }}>{resource.description}</Typography>
                <Box sx={{ textAlign: 'right', flexGrow: 1 }}>
                    {pricingModel && <Button variant='contained' size='small' onClick={() => handleSelect(resource, pricingModel)}><Trans i18nKey='Buttons.select' /></Button>}
                </Box>
            </Box>
        }

    });

    return (
        <Dialog open={props.open ? true : false} fullWidth maxWidth='md'>
            <DialogTitle id="form-dialog-title">{i18next.t('ResourceFinderModal.title') + ' (' + props.resourceType?.name + ')'} <IconButton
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
