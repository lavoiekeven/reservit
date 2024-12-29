import { Autocomplete, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, MenuItem, TextField, Typography } from '@mui/material';
import Grid from '@mui/material/Grid2';
import i18next from 'i18next';
import React, { useState } from 'react';
import request from '../../../../helpers/myAxios';

import DeleteIcon from '@mui/icons-material/Delete';
import { useEffect } from 'react';
import { Trans } from 'react-i18next';
import { v4 as uuidv4 } from 'uuid';
import { DataModel, ResourceType } from '../../../../types/Resource';
import { useNotify } from '../../../Notify/NotifyProvider';

export const UNIT_TYPE = ["mm", "cm", "m", "in", "ft"];
export const DATA_TYPE = ["boolean", "string", "number", "length", "surface", "volume", "combobox", "combobox_multiple"];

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

export interface ResourceTypeEditorModalProps {
    open?: boolean,
    onSave?: (object: ResourceType) => void,
    onAbort?: () => void,
    editResourceType?: ResourceType | null
}

interface IFormData {
    id: string,
    alias: string,
    name: string,
    description: string,
    data_models: DataModel[]
}

const ResourceTypeEditorModal = (props: ResourceTypeEditorModalProps) => {
    const notify = useNotify();
    const emptyFormData: IFormData = {
        id: '',
        alias: '',
        name: '',
        description: '',
        data_models: []
    }

    const [inputValue, setInputValue] = React.useState('');

    const [errors, setErrors] = useState<string[]>([]);

    const [formData, setFormData] = useState<IFormData>(emptyFormData);

    const isEdition = (props.editResourceType) ? true : false;

    const loadResource = (resourceType: ResourceType) => {
        if (resourceType) {
            const formData: IFormData = { ...emptyFormData, ...resourceType };
            formData.data_models.forEach(item => {
                if (!item.uuid)
                    item.uuid = uuidv4();
            });
            setFormData(formData);
        }
    }

    useEffect(() => {
        if (props.editResourceType)
            loadResource(props.editResourceType);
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

    const handleAddDataAttribute = () => {
        const newFormData: IFormData = { ...formData };
        newFormData.data_models.push({ uuid: uuidv4(), alias: '', name: "", type: "string", });
        setFormData(newFormData);
    }

    const handleRemoveDataAttribute = (uuid: string) => {
        let newFormData = { ...formData }
        newFormData.data_models = newFormData.data_models.filter(item => item.uuid != uuid);
        setFormData(newFormData);
    }

    const handleSubmit = (e: React.FormEvent | null) => {
        const resourceToPost: ResourceType = {
            ...formData
        };

        if (formData.id)
            resourceToPost.id = formData.id;

        let newErrors: string[] = [];
        if (!formData.name)
            newErrors.push('name');

        formData.data_models.forEach(item => {
            if (!item.name)
                newErrors.push(item.uuid + 'name');
        })

        if (newErrors.length) {
            setErrors(newErrors);
            return;
        }

        request().post('api/resourcetype', resourceToPost).then((res) => {
            let createdResource = resourceToPost;
            if (!createdResource.id) {
                createdResource.id = res.data.id;
            }
            if (props.onSave)
                props.onSave(createdResource);

            notify.success(i18next.t(isEdition ? 'ResourceTypeEditor.msgResourceModified' : 'ResourceTypeEditor.msgResourceCreated'));
            handleClear();

        }).catch((err) => {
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

    const handleDataChange = (uuid: String, attribute: string, value: string) => {
        const newFormData: IFormData = { ...formData };
        newFormData.data_models.forEach((item: DataModel) => {
            if (item.uuid === uuid) {
                const anyItem: any = item;
                anyItem[attribute] = value;
            }
        });
        setFormData(newFormData);
    }

    const handleChangePossibleValues = (uuid: string, value: string[]) => {

        const newFormData: IFormData = { ...formData };
        newFormData.data_models.forEach((item: DataModel) => {
            if (item.uuid === uuid) {
                item.values = value;
            }
        });
        setFormData(newFormData);
    }

    const handleBarcodesBlur = (dataAttribute: DataModel) => {
        if (inputValue && dataAttribute.values && dataAttribute.values.includes(inputValue)) {
            dataAttribute.values.push(inputValue);
            setFormData({ ...formData });
            setInputValue('');
        }
    }

    const isError = (componentId: string) => {
        return errors.includes(componentId);
    }

    const getAdditionalTypeComponent = (dataAttribute: DataModel) => {
        if (dataAttribute.type === 'length' || dataAttribute.type === 'surface' || dataAttribute.type === 'volume') {
            return [<Grid size={3}>
                <TextField name="default_unit" fullWidth label={i18next.t('ResourceTypeEditor.default_unit')} size='small'
                    value={dataAttribute.default_unit ? dataAttribute.default_unit : ''}
                    onChange={e => handleDataChange(dataAttribute.uuid, "default_unit", e.target.value)} variant="filled" select>
                    {UNIT_TYPE.map(item => <MenuItem key={item} value={item}>{item}</MenuItem>)}
                </TextField>
            </Grid>,
            <Grid size={2} />
            ];
        }
        else if (dataAttribute.type === 'combobox' || dataAttribute.type === 'combobox_multiple') {
            return <Grid size={5}>
                <Autocomplete size="small" multiple id={dataAttribute.uuid} options={[]} freeSolo
                    value={dataAttribute.values ? dataAttribute.values : []}
                    onChange={(event: any, value: any, reason: any, details: any) => handleChangePossibleValues(dataAttribute.uuid, value)}
                    onBlur={(e) => handleBarcodesBlur(dataAttribute)}
                    renderTags={(value: string[], getTagProps) =>
                        value.map((option: string, index: number) => (
                            <Chip variant="outlined" label={option} {...getTagProps({ index })} />
                        ))
                    }
                    renderInput={(params) => (
                        <TextField
                            {...params}
                            variant="outlined"
                            label={i18next.t('ResourceTypeEditor.possibleValues')}
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                        />
                    )}
                />
            </Grid>
        }

        return <Grid size={5} />
    }

    return (
        <Dialog open={props.open ? true : false} fullWidth maxWidth='md'>
            <DialogTitle id="form-dialog-title">{isEdition ? <Trans i18nKey='ResourceTypeEditor.titleEditResource' /> : <Trans i18nKey='ResourceTypeEditor.titleCreateResource' />}</DialogTitle>
            <DialogContent sx={{ width: '100%', pt: 2 }}>
                <Grid component="form" container spacing={1} alignItems='flex-start' justifyContent="center">
                    <Grid container spacing={1} size={12}>
                        <Grid size={12}>
                            <Typography sx={{}} variant='overline' color='primary'><Trans i18nKey='ResourceTypeEditor.general' /></Typography>
                        </Grid>
                        <Grid size={12}>
                            <TextField id="name" fullWidth label={i18next.t('ResourceTypeEditor.name')} size='small'
                                value={formData.name} onChange={handleChange} variant="filled" required error={isError('name')} />
                        </Grid>
                        <Grid size={12}>
                            <TextField id={"alias"} fullWidth label={i18next.t('ResourceTypeEditor.alias')} size='small'
                                value={formData.alias} onChange={handleChange} variant="filled" />
                        </Grid>
                        <Grid size={12}>
                            <TextField id="description" fullWidth label={i18next.t('ResourceTypeEditor.description')} size='small' multiline
                                rows={4} value={formData.description} onChange={handleChange} variant="filled" />
                        </Grid>
                        <Grid size={12}>
                            <Typography sx={{ pt: 1 }} variant='overline' color='primary'><Trans i18nKey='ResourceTypeEditor.attributes' /></Typography>
                        </Grid>
                        {formData.data_models.map(item => {
                            return <Grid container spacing={1} size={12}>
                                <Grid size={2}>
                                    <TextField id={"alias" + item.uuid} fullWidth label={i18next.t('ResourceTypeEditor.alias')} size='small'
                                        value={item.alias} onChange={e => handleDataChange(item.uuid, "alias", e.target.value)} variant="filled" />
                                </Grid>
                                <Grid size={2}>
                                    <TextField id={"name" + item.uuid} fullWidth label={i18next.t('ResourceTypeEditor.name')} size='small'
                                        value={item.name} onChange={e => handleDataChange(item.uuid, "name", e.target.value)} required variant="filled"
                                        error={isError(item.uuid + 'name')} />
                                </Grid>
                                <Grid size={2}>
                                    <TextField name="type" fullWidth label={i18next.t('ResourceTypeEditor.dataAttributeType')} size='small'
                                        value={item.type} onChange={e => handleDataChange(item.uuid, "type", e.target.value)} variant="filled" select>
                                        {DATA_TYPE.map(item => <MenuItem key={item} value={item}>{i18next.t('DataType.' + item)}</MenuItem>)}
                                    </TextField>
                                </Grid>
                                {getAdditionalTypeComponent(item)}
                                <Grid size={1}>
                                    <IconButton aria-label="delete" onClick={e => handleRemoveDataAttribute(item.uuid)} size='large'>
                                        <DeleteIcon />
                                    </IconButton>
                                </Grid>
                            </Grid>
                        })}
                        <Grid size={12}>
                            <Button variant='contained' onClick={handleAddDataAttribute}><Trans i18nKey='buttons.addAttribute' /></Button>
                        </Grid>
                    </Grid>
                </Grid>
            </DialogContent>
            <DialogActions>
                <Button variant='contained' color='primary' onClick={handleSubmit}>{isEdition ? <Trans i18nKey='buttons.edit' /> : <Trans i18nKey='buttons.create' />}</Button>
                <Button variant='outlined' color='primary' onClick={handleAbort}><Trans i18nKey='buttons.cancel' /></Button>
            </DialogActions>
        </Dialog >
    )
}

export default ResourceTypeEditorModal