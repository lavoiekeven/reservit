import { Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Grid, IconButton, MenuItem, TextField, Typography } from '@mui/material';
import i18next from 'i18next';
import React, { ChangeEvent, useState } from 'react';
import request from '../../../../helpers/myAxios';

import DeleteIcon from '@mui/icons-material/Delete';
import moment from 'moment';
import { useEffect } from 'react';
import { Trans } from 'react-i18next';
import { makeResourceDatas } from '../../../../helpers/ResourceMaker';
import { PricingModel } from '../../../../types/PricingModel';
import { Data, DataModel, Resource, ResourceType } from '../../../../types/Resource';
import { useNotify } from '../../../Notify/NotifyProvider';
import { DataEditor } from './DataEditor';
import PricingModelPicker from './PricingModelPicker';
import PublicProductDescriptionDialog from '../../Public/PublicProductDescriptionDialog';

export interface MultipleImagePickerProps {
    onChange: (images: string[]) => void,
    imagesUids: string[]
}

const MultipleImagePicker = (props: MultipleImagePickerProps) => {

    const handleUploadImage = (
        e: ChangeEvent<HTMLInputElement>
    ) => {
        const file = e.target.files?.[0];
        if (!file)
            return;

        const fdata = new FormData();
        fdata.append('file', file);
        request().post('/api/image', fdata, {
            headers: {
                'Content-Type': 'multipart/form-data',
            }
        }).then((res) => {
            if (res.data)
                props.onChange([...props.imagesUids, res.data]);

        }).catch((err) => {
        });
    }

    const handleDelete = (index: number) => {
        props.onChange(props.imagesUids.filter((_, i) => i !== index));
    };

    return (
        <Box>
            <Typography variant="h6" gutterBottom>
                Select Images
            </Typography>
            <Button variant="contained" component="label">
                Upload Images
                <input
                    type="file"
                    accept="image/*"
                    multiple
                    hidden
                    onChange={handleUploadImage}
                />
            </Button>

            <Box mt={2} sx={{
                display: 'flex',
                overflowX: 'auto',
                gap: 2,
                py: 1,
                '&::-webkit-scrollbar': { height: 6 },
                '&::-webkit-scrollbar-thumb': {
                    backgroundColor: '#aaa',
                    borderRadius: 3
                }
            }}>
                {props.imagesUids.map((uid, index) => (
                    <Box
                        key={index}
                        position="relative"
                        width={100}
                        height={100}
                        sx={{ borderRadius: 2, overflow: 'hidden', boxShadow: 1 }}
                    >
                        <Box
                            component="img"
                            src={`/api/images/${uid}`}
                            alt={`preview-${index}`}
                            sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        <IconButton
                            size="small"
                            onClick={() => handleDelete(index)}
                            sx={{
                                position: 'absolute',
                                top: 2,
                                right: 2,
                                backgroundColor: 'rgba(0,0,0,0.5)',
                                color: 'white',
                                '&:hover': { backgroundColor: 'rgba(0,0,0,0.7)' }
                            }}
                        >
                            <DeleteIcon fontSize="small" />
                        </IconButton>
                    </Box>
                ))}
            </Box>
        </Box>
    );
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
        product_description: '',
        resource_type_id: '',
        active: true,
        specs: {},
        pricing_model_ids: [],
        image_uids: []
    }

    const [errors, setErrors] = useState<string[]>([]);
    const [showPreview, setShowPreview] = useState(false);


    const [formData, setFormData] = useState<Resource>(emptyFormData);
    const [selectedResourceType, setSelectedResourceType] = useState<ResourceType | null>(null);

    const isEdition = (props.editResource) ? true : false;

    useEffect(() => {
        if (props.editResource) {
            const resource = props.editResource;

            if (props.editResource.id) {
                const resourceType = props.resourceTypes.find(item => item.id === resource.resource_type_id);
                const specs = makeResourceDatas(resourceType);
                const newFormData = { ...emptyFormData, ...resource };
                //Adding possibly missing resource specification or remove deprecated ones.
                newFormData.specs = {};
                Object.keys(specs).forEach(key => {
                    if (resource.specs[key])
                        newFormData.specs[key] = resource.specs[key];
                    else
                        newFormData.specs[key] = specs[key];
                })

                if (!newFormData.image_uids)
                    newFormData.image_uids = [];

                setSelectedResourceType(resourceType ? resourceType : null);
                setFormData(newFormData);
            }
        }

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

        request().post('/api/resource', resourceToPost).then((res) => {
            let createdResource = resourceToPost;
            if (!createdResource.id)
                createdResource.id = res.data.id;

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
                            <TextField id="description" fullWidth label={i18next.t('ResourceEditor.description')} size='small' value={formData.description} onChange={handleChange} variant="filled" error={isError('description', true)} />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField id="product_description" fullWidth label={i18next.t('ResourceEditor.product_description')} size='small' multiline
                                rows={4} value={formData.product_description} onChange={handleChange} variant="filled" error={isError('product_description', true)} />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField name="resource_type_id" value={formData.resource_type_id} label={i18next.t('ManageResourceView.resourceType')}
                                onChange={handleTypeChange} select fullWidth size='small'>
                                {props.resourceTypes.map(item => { return <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem> })}
                            </TextField>
                        </Grid>
                        <Grid item xs={12}>
                            <FormControlLabel control={<Checkbox checked={formData.allow_online_reservation} onChange={e => setFormData(prev => { return { ...prev, allow_online_reservation: e.target.checked } })} size='small' />} label={i18next.t('SellingModelEditor.allowOnlineReservation')} />
                        </Grid>
                        <Grid item xs={12}>
                            <MultipleImagePicker imagesUids={formData.image_uids ?? []} onChange={(imageUids: string[]) => { setFormData(prev => { return { ...prev, image_uids: imageUids } }) }} />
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
                                return <DataEditor key={key} data={formData.specs[key]} id={key} dataModel={getDataModel(key)} onChange={handleDataChange}></DataEditor>
                            })
                            : <Grid item xs={12}><Typography variant='caption' color='text.disabled'><Trans i18nKey='ResourceEditor.msgNoSpecification' /></Typography></Grid>
                    }
                </Grid>
            </DialogContent>
            <DialogActions>
                <Button variant='outlined' color='primary' onClick={() => setShowPreview(true)}>
                    {<Trans i18nKey='Buttons.preview' />}
                </Button>
                <Box sx={{ flexGrow: 1 }}></Box>
                <Button variant='contained' color='primary' onClick={handleSubmit}>
                    {isEdition ? <Trans i18nKey='Buttons.edit' /> : <Trans i18nKey='Buttons.create' />}
                </Button>
                <Button variant='outlined' color='primary' onClick={handleAbort}>
                    <Trans i18nKey='Buttons.cancel' />
                </Button>
            </DialogActions>
            <PublicProductDescriptionDialog onClose={() => setShowPreview(false)} resource={showPreview ? formData : null} />
        </Dialog >
    )
}

export default ResourcesEditorModal
