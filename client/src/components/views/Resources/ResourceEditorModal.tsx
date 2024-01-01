import React, { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, Grid, TextField, DialogActions, Button, Box, Typography, Checkbox, FormControlLabel, Chip, FormControl, InputLabel, MenuItem, OutlinedInput, Select, IconButton, InputAdornment } from '@mui/material';
import request from '../../../helpers/myAxios'
import i18next from 'i18next';

import { Trans } from 'react-i18next';
import { useNotify } from '../../Notify/NotifyProvider';
import { useEffect } from 'react';
import { BooleanData, ComboBoxData, ComboBoxMultipleData, Data, DataModel, LengthData, NumberData, Resource, StringData, SurfaceData, VolumeData } from '../../../types/Resource';
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete';
import { ResourceType } from '../../../types/Resource';
import { DataEditor } from './DataEditor';
import ListPicker from './ListPicker';
import { PricingModel } from '../../../types/PricingModel';
import moment from 'moment';
import { makeResourceDatas } from '../../../helpers/ResourceMaker';
import PricingModelPicker from './PricingModelPicker';

const ITEM_HEIGHT = 48;
const ITEM_PADDING_TOP = 8;
const MenuProps = {
    PaperProps: {
        style: {
            maxHeight: ITEM_HEIGHT * 4.5 + ITEM_PADDING_TOP,
            width: 250,
        },
    },
};

export interface ResourcesEditorModalProps {
    open?: boolean,
    onSave?: (object: Resource) => void,
    onAbort?: () => void,
    editResource?: Resource | null,
    resourceTypes: ResourceType[],
    pricingModels: PricingModel[]
}

const ResourcesEditorModal = (props: ResourcesEditorModalProps) => {
    const notify = useNotify();
    const emptyFormData: Resource = {
        id: '',
        name: '',
        description: '',
        resource_type_id: '',
        active: true,
        specs: {},
        pricing_model_ids: []
    }

    const [errors, setErrors] = useState<string[]>([]);

    const [formData, setFormData] = useState<Resource>(emptyFormData);
    const [selectedResourceType, setSelectedResourceType] = useState<ResourceType | null>(null);

    const isEdition = (props.editResource) ? true : false;

    const loadResource = (resource: Resource) => {
        if (resource.id) {
            const resourceType = props.resourceTypes.find(item => item.id === resource.resource_type_id);
            const specs = makeResourceDatas(resourceType);
            const formData = { ...emptyFormData, ...resource };
            //Adding possibly missing resource specification or remove deprecated ones.
            formData.specs = {};
            Object.keys(specs).forEach(key => {
                if (resource.specs[key])
                    formData.specs[key] = resource.specs[key];
                else
                    formData.specs[key] = specs[key];
            })

            setSelectedResourceType(resourceType ? resourceType : null);
            setFormData(formData);
        }
    }

    useEffect(() => {
        if (props.editResource)
            loadResource(props.editResource);
        else
            handleClear();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props])

    const handleClear = () => {
        setErrors([]);
        setFormData(emptyFormData);
    }

    const handleAbort = () => {
        if (props.onAbort)
            props.onAbort();
        handleClear();
    }

    const handleSubmit = (e: React.FormEvent | null) => {
        const resourceToPost: Resource = {
            ...formData
        };

        if (formData.id)
            resourceToPost.id = formData.id;

        let newErrors: string[] = [];
        if (!formData.name)
            newErrors.push('name');


        if (newErrors.length) {
            setErrors(newErrors);
            return;
        }

        request()['post']('/resource', resourceToPost).then((res) => {
            let createdResource = resourceToPost;
            if (!createdResource.id) {
                createdResource.id = res.data.id;
            }
            if (props.onSave)
                props.onSave(createdResource);

            notify.success(i18next.t(isEdition ? 'ResourceEditor.msgResourceModified' : 'ResourceEditor.msgResourceCreated'));
            handleClear();

        }).catch((err) => {
            if (err?.response?.data?.error === 'Barcode already in use')
                notify.error(i18next.t('ResourceEditor.msgBarcodeInUse'));
            else
                notify.error(err.message);
        });

        if (e)
            e.preventDefault();
    }

    const handleChange = (event: any) => {
        const newFormData: any = { ...formData };
        let field = event.target.id;
        if (!field)
            field = event.target.name;
        newFormData[field] = event.target.value;
        setFormData(newFormData);
    }

    const handleTypeChange = (event: any) => {
        const newFormData: any = { ...formData };
        let field = event.target.id;
        if (!field)
            field = event.target.name;
        newFormData[field] = event.target.value;

        let resourceType = props.resourceTypes.find(item => item.id === event.target.value);
        setSelectedResourceType(resourceType ? resourceType : null);
        newFormData.specs = makeResourceDatas(resourceType);

        setFormData(newFormData);
    }

    const handleStatusCheckChange = (event: any) => {
        const newFormData: any = { ...formData };
        newFormData.status = event.target.checked ? 'enabled' : 'disabled';
        setFormData(newFormData);
    }

    const handlePriceModelChange = (newPricingModeldIds: string[]) => {
        const newFormData: any = { ...formData };
        newFormData.pricing_model_ids = newPricingModeldIds;
        setFormData(newFormData);
    }

    const handleDataChange = (key: string, newData: Data) => {
        const newFormData: any = { ...formData };
        newFormData.specs[key] = newData;
        setFormData(newFormData);

    }

    const getDataModel = (uuid: string): DataModel => {
        if (selectedResourceType) {
            const dataModel = selectedResourceType.data_models.find(item => item.uuid === uuid);
            if (dataModel)
                return dataModel;
        }
        return { uuid: '', name: '', type: 'string' }
    }

    const isError = (componentId: string, isRequired: boolean) => {
        if (isRequired)
            return errors.includes(componentId);
        return false;
    }

    const formatSecondaryText = (pricingModel: PricingModel) => {
        return moment(pricingModel.start_date).format('YYYY-MM-DD') + ' ' + i18next.t('SellingModelView.to') + ' ' +
            moment(pricingModel.end_date).format('YYYY-MM-DD')
        return '';
    }

    return (
        <Dialog open={props.open ? true : false} fullWidth maxWidth='md'>
            <DialogTitle id="form-dialog-title">{isEdition ? <Trans i18nKey='ResourceEditor.titleEditResource' /> : <Trans i18nKey='ResourceEditor.titleCreateResource' />}</DialogTitle>
            <DialogContent sx={{ width: '100%', pt: 2 }}>
                <Grid container spacing={1}>

                    <Grid item xs={12}>
                        <Typography variant='overline' color='primary'><Trans i18nKey='ResourceEditor.general' /></Typography>
                    </Grid>
                    <Grid item container xs={6} spacing={1}>
                        <Grid item xs={12}>
                            <TextField id="name" fullWidth label={i18next.t('ResourceEditor.name')} size='small'
                                value={formData.name} onChange={handleChange} variant="filled" required error={isError('name', true)} />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField id="description" fullWidth label={i18next.t('ResourceEditor.description')} size='small' multiline
                                rows={4} value={formData.description} onChange={handleChange} variant="filled" error={isError('description', true)} />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField name="resource_type_id" value={formData.resource_type_id} label={i18next.t('ManageResourceView.resourceType')}
                                onChange={handleTypeChange} select fullWidth size='small'>
                                {props.resourceTypes.map(item => { return <MenuItem value={item.id}>{item.name}</MenuItem> })}
                            </TextField>
                        </Grid>
                    </Grid>
                    <Grid item container xs={6} spacing={1}>
                        <PricingModelPicker pricingModels={props.pricingModels} pricingModelIds={formData.pricing_model_ids as string[]} onChange={handlePriceModelChange} />
                    </Grid>
                    <Grid item xs={12}>
                        <Typography variant='overline' color='primary'><Trans i18nKey='ResourceEditor.specification' /></Typography>
                    </Grid>
                    {
                        Object.keys(formData.specs).length ?
                            Object.keys(formData.specs).map(key => {
                                return <DataEditor data={formData.specs[key]} id={key} dataModel={getDataModel(key)} onChange={handleDataChange}></DataEditor>
                            })
                            : <Grid item xs={12}><Typography variant='caption' color='text.disabled'><Trans i18nKey='ResourceEditor.msgNoSpecification' /></Typography></Grid>
                    }
                </Grid>
            </DialogContent>
            <DialogActions>
                <Button variant='contained' color='primary' onClick={handleSubmit}>{isEdition ? <Trans i18nKey='buttons.edit' /> : <Trans i18nKey='buttons.create' />}</Button>
                <Button variant='outlined' color='primary' onClick={handleAbort}><Trans i18nKey='buttons.cancel' /></Button>
            </DialogActions>
        </Dialog >
    )
}

export default ResourcesEditorModal
