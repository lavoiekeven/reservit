import React, { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, Grid, TextField, DialogActions, Button, Box, Typography, Checkbox, FormControlLabel, MenuItem, IconButton } from '@mui/material';
import request from '../../../helpers/myAxios'
import i18next from 'i18next';

import { Trans } from 'react-i18next';
import { useNotify } from '../../Notify/NotifyProvider';
import { useEffect } from 'react';
import { IGate } from '../../../data/IGate';
import { IReservation } from '../../../data/IReservation';
import { makeStyles } from '../../hooks/makeStyles';
import { IData, IDataModel, IResource, IResourceType } from '../../../data/IResource';
import { ISellingModel } from '../../../data/ISellingModel';
import { DatePicker, LocalizationProvider } from '@mui/lab';
import AdapterDateFns from '@mui/lab/AdapterDateFns';
import moment from 'moment';
import { Country, State, City } from 'country-state-city';

import CloseIcon from '@mui/icons-material/Close';
import ClearIcon from '@mui/icons-material/Clear';
import ImageSearchIcon from '@mui/icons-material/ImageSearch';
import TravelExploreIcon from '@mui/icons-material/TravelExplore';
import { DataPicker } from './DataPicker';
import { makeResourceDatas } from '../../../helpers/ResourceMaker';

export interface Props {
    open?: boolean,
    scheduledDate?: Date,
    duration?: number,
    onSelect?: (resource: IResource, startDate: Date, duration: number, sellingModel: ISellingModel) => void,
    onAbort?: () => void,
    resourceType: IResourceType | null
}

const ResourceFinderModal = (props: Props) => {
    const notify = useNotify();
    const emptyFormData: any = {
        scheduledDate: new Date(),
        duration: 1,
        datas: {}
    }

    const [errors, setErrors] = useState<string[]>([]);
    const [formData, setFormData] = useState<any>(emptyFormData);
    const [availableResources, setAvailableResources] = useState<IResource[]>([]);
    const [sellingModel, setSellingModel] = useState<ISellingModel | null>(null);

    useEffect(() => {
        setFormData({
            scheduledDate: props.scheduledDate ? props.scheduledDate : formData.scheduledDate,
            duration: props.duration ? props.duration : formData.duration,
            datas: makeResourceDatas(props.resourceType)
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props.open])


    const handleClear = () => {
        setErrors([]);
        setAvailableResources([]);
        setSellingModel(null);
        setFormData(emptyFormData);
    }

    const handleAbort = () => {
        if (props.onAbort)
            props.onAbort();
        handleClear();
    }

    const handleFindReservation = () => {
        let newErrors: string[] = [];
        if (!formData.scheduledDate)
            newErrors.push('scheduledDate');

        if (!formData.duration)
            newErrors.push('duration');

        if (newErrors.length) {
            setErrors(newErrors);
            return;
        }

        const filter: any = {
            scheduledDate: formData.scheduledDate,
            duration: formData.duration,
            resourceType_id: props.resourceType?._id,
            datas: {}
        }

        Object.keys(formData.datas).forEach(key => {
            if (formData.datas[key].active) {
                filter.datas[key] = formData.datas[key];
            }
        })

        request()['post']('/findresourceschedule', { ...filter }).then((res) => {
            if (!res.data.resources || res.data.resources.length == 0) {
                notify.error(i18next.t('ResourceFinderModal.msgNoResourceFound'));
                setAvailableResources([]);
            }
            else {
                setAvailableResources(res.data.resources);
                setSellingModel(res.data.sellingModel);
            }
        }).catch((err) => {
            notify.error(err.message);
        });
    }

    const handleChange = (event: any) => {
        const newFormData: any = { ...formData };
        let keys = event.target.name.split('.');
        if (keys.length === 0)
            keys = event.target.id.split('.');

        if (keys.length === 1)
            newFormData[keys[0]] = event.target.value;
        else if (keys.length === 2)
            newFormData[keys[0]][keys[1]] = event.target.value;
        setFormData(newFormData);
    }

    const handleTypedDataChange = (field: string, value: any) => {
        const newFormData: any = { ...formData };

        newFormData[field] = value;
        setFormData(newFormData);
    }

    const handleDataChange = (key: string, newData: IData) => {
        const newFormData: any = { ...formData };
        newFormData.datas[key] = newData;
        setFormData(newFormData);

    }

    const handleActiveDataChange = (key: string, active: boolean) => {
        const newFormData: any = { ...formData };
        newFormData.datas[key].active = active;
        setFormData(newFormData);
    }

    const getDataModel = (uuid: string): IDataModel => {
        if (props.resourceType) {
            const dataModel = props.resourceType.dataModels.find(item => item.uuid === uuid);
            if (dataModel)
                return dataModel;
        }
        return { uuid: '', order: -1, name: '', type: 'string' }
    }

    const isError = (componentId: string) => {
        return errors.includes(componentId);
    }

    let resourceOptions: any[] = [];

    if (props.resourceType) {
        resourceOptions = Object.keys(formData.datas).map(key => {
            return <DataPicker data={formData.datas[key]} _id={key} dataModel={getDataModel(key)} onChange={handleDataChange} active={formData.datas[key].active ? true : false} onActiveChange={handleActiveDataChange}></DataPicker>
        })
    }

    const handleSelect = (resource: IResource) => {
        if (props.onSelect && sellingModel)
            props.onSelect(resource, formData.scheduledDate, formData.duration, sellingModel);
        handleClear();
    }

    const results = availableResources.map(item => {
        return [
            <Grid item xs={10}>
                <Typography variant='h6'>{item.name}</Typography>
            </Grid>,
            <Grid item xs={2}>
                <Box sx={{ width: '100%', textAlign: 'right' }}>
                    <Button variant='outlined' color='inherit' onClick={() => handleSelect(item)}><Trans i18nKey='buttons.select' /></Button>
                </Box>
            </Grid>
        ]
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
                <LocalizationProvider dateAdapter={AdapterDateFns}>
                    <Grid container spacing={1}>
                        <Grid item xs={12}>
                            <Typography variant='overline' color='primary'><Trans i18nKey='ResourceFinderModal.when' /></Typography>
                        </Grid>
                        <Grid item xs={6}>
                            <DatePicker openTo="month" views={['month', 'day']} label={i18next.t('ReservationEditorModal.startDate')} value={formData.scheduledDate}
                                onChange={(newValue) => handleTypedDataChange('scheduledDate', newValue)} inputFormat='yyyy-MM-dd'
                                renderInput={(params) => <TextField name='scheduledDate' {...params} fullWidth helperText={null} size='small' variant="filled" required error={isError('scheduledDate')} />}
                            />
                        </Grid>
                        <Grid item xs={6}>
                            <TextField name="duration" fullWidth label={i18next.t('ReservationEditorModal.duration')} size='small'
                                value={formData.duration} onChange={handleChange} variant="filled" required error={isError('duration')} />
                        </Grid>
                        <Grid item xs={12}>
                            <Typography variant='overline' color='primary'><Trans i18nKey='ResourceFinderModal.options' /></Typography>
                        </Grid>
                        {resourceOptions}
                        <Grid item xs={12}>
                            <Box sx={{ width: '100%', textAlign: 'right' }}>
                                <Button variant='contained' color='primary' onClick={handleFindReservation}><Trans i18nKey='buttons.search' /></Button>
                            </Box>
                        </Grid>

                        <Grid item xs={12}>
                            <Typography variant='overline' color='primary'><Trans i18nKey='ResourceFinderModal.availableResources' /></Typography>
                        </Grid>
                    </Grid>
                    <Grid container spacing={1} >
                        {results}
                    </Grid>
                </LocalizationProvider>
            </DialogContent>
        </Dialog >
    )

}

export default ResourceFinderModal
