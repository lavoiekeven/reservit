import React from 'react';
import { Box, Button, Grid, MenuItem, Paper, TextField, useTheme } from '@mui/material';

import i18next from 'i18next';
import { useEffect, useRef, useState } from 'react';
import { Trans } from 'react-i18next';
import request from '../../../../helpers/myAxios';
import Header from '../../../Header';
import { useNotify } from '../../../Notify/NotifyProvider';
import ResourceEditorModal from './ResourceEditorModal';

import { AxiosError } from 'axios';
import moment from 'moment';
import { useCallback } from 'react';
import { PricingModel } from '../../../../types/PricingModel';
import { Resource, ResourceType } from '../../../../types/Resource';
import { useConfirm } from '../../../modals/ConfirmModal';

import { ColDef, RowDoubleClickedEvent, SelectionChangedEvent } from 'ag-grid-community';
import { AgGridReact } from 'ag-grid-react'; // React Data Grid Component
import { AllCommunityModule, ModuleRegistry } from 'ag-grid-community';
ModuleRegistry.registerModules([AllCommunityModule]);



var doit: any;

interface ManageResourceViewProps {
}

function ManageResourceView(props: ManageResourceViewProps) {
    const theme = useTheme();
    const notify = useNotify();
    const confirm = useConfirm();
    const parentRef = useRef<HTMLDivElement>(null);

    const initialFilter: any = { name: '', resource_type_id: '' }
    const [filter, setFilter] = useState<any>(initialFilter);
    const [resourceRows, setResourceRows] = useState<Resource[]>([]);
    const [selectedResource, setSelectedResource] = useState<Resource | null>(null);

    const [editResource, setEditResource] = useState<Resource | null>(null);
    const [openResourceEditor, setOpenResourceEditor] = useState(false);

    const [resourceTypes, setResourceTypes] = useState<ResourceType[]>([]);
    const [pricingModels, setPricingModels] = useState<PricingModel[]>([]);
    const [colDefs, setColDefs] = useState<ColDef<Resource, any>[]>([]);

    const updateColDef = () => {
        setColDefs([
            { headerName: i18next.t('ManageResourceView.name'), valueGetter: p => p.data?.name },
            { headerName: i18next.t('ManageResourceView.description'), valueGetter: p => p.data?.description },
            { headerName: i18next.t('ManageResourceView.resourceType'), valueGetter: p => getTypeName(p.data?.resource_type_id) },
            { headerName: i18next.t('ManageResourceView.pricingModel'), valueGetter: p => getPricingModelLabel(p.data?.pricing_model_ids) },
            { headerName: i18next.t('ManageResourceView.pricingModel'), valueGetter: p => getSpecificationsLabel(p.data), flex: 1 },
            {
                headerName: i18next.t('ManageResourceView.active'), valueGetter: p => p.data?.active, cellRenderer: 'agCheckboxCellRenderer',
                cellEditor: 'agCheckboxCellEditor', maxWidth: 75
            }
        ]);
    }

    const updateFilterValue = () => {
        request().get('/api/resourcetype', { params: {} }).then((res) => {
            setResourceTypes(res.data);
        }).catch((err) => {
            setResourceTypes([]);
        });

        request().get('/api/pricingmodel', { params: {} }).then((res) => {
            setPricingModels(res.data);
        }).catch((err) => {
            setPricingModels([]);
        });
    }

    const handleSearch = () => {

        let params = { ...filter };

        for (const key of Object.keys(params)) {
            if (!params[key])
                delete params[key];
        }

        request().get('/api/resource', { params: params }).then((res) => {
            setResourceRows(res.data);
        }).catch((err) => {
            if (err.response && err.response.status === 404)
                setResourceRows([]);
            else
                notify.error(i18next.t('ObjectDialogs.msgNoObjectFound'));
        });
    }

    const forceRender = () => {
        setResourceRows([...resourceRows]);
    }

    //Force recalculate table size on first render
    useEffect(() => {
        forceRender();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [parentRef]);

    useEffect(() => {
        updateFilterValue();
        handleSearch();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    useEffect(() => {
        updateColDef();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [resourceTypes, pricingModels]);

    //Force redraw on browser size change
    window.onresize = function () {
        clearTimeout(doit);
        doit = setTimeout(() => { forceRender(); }, 100);
    };

    const handleReset = () => {
        setFilter(initialFilter);
        setResourceRows([]);
        setSelectedResource(null);
    }

    const handleChange = (event: any) => {
        let field = event.target.id;
        if (!field)
            field = event.target.name;
        setFilter({ ...filter, [field]: event.target.value });
    }

    const handleKeyPress = (e: any) => {
        if (e.key === 'Enter')
            handleSearch();
    }

    const handleAdd = () => {
        setEditResource(null);
        setOpenResourceEditor(true);
    }

    const handleDelete = () => {
        if (selectedResource) {
            confirm({
                description: i18next.t('ManageResourceView.msgConfirmDelete'),
                confirmationText: i18next.t('buttons.yes'),
                cancellationText: i18next.t('buttons.no')
            }).then(() => {
                request().delete('/api/resource/' + selectedResource.id).then((res) => {
                    handleSearch();
                    notify.success(i18next.t('ManageResourceView.msgResourceDeleted'));
                }).catch((err: AxiosError) => {
                    if (err.response?.status === 409)
                        notify.error(i18next.t('ManageResourceView.msgCantDelete'));
                    else
                        notify.error(i18next.t('ManageResourceView.msgNoResourceFound'));
                });
            })
        }
    }

    const handleAssign = () => {

    }

    const handleEdit = () => {
        if (selectedResource) {
            setEditResource(selectedResource);
            setOpenResourceEditor(true);
        }
    }

    let parentHeight = 500;
    if (parentRef && parentRef.current && parentRef.current.offsetHeight)
        parentHeight = parentRef.current.offsetHeight;

    const getTypeName = (id: string | undefined): string => {
        if (id) {
            let name = resourceTypes.find(item => item.id === id)?.name;
            return name ?? '';
        }
        return '';
    }

    const getSpecificationsLabel = (resource: Resource | undefined): string => {
        let label = '';
        if (resource) {
            let resourceType = resourceTypes.find(item => item.id === resource.resource_type_id);

            if (resourceType) {
                for (const [key, value] of Object.entries(resource.specs)) {
                    let translatedKey = resourceType.data_models.find(item => item.uuid === key)?.name;
                    let translatedValue: string = value.value.toString();
                    translatedValue = translatedValue.replace("true", "1");
                    translatedValue = translatedValue.replace("false", "0");

                    if (label)
                        label += ', ';
                    label += translatedKey + ': ' + translatedValue;
                }
            }
        }
        return label;
    }

    const getPricingModelLabel = (ids: string[] | undefined): string => {
        let label = "";
        if (ids) {
            for (let pricing_model of ids) {
                let pm = pricingModels.find(item => item.id === pricing_model);
                if (pm) {
                    if (label.length)
                        label += ", ";
                    label += pm.name + " (" + moment(pm.start_date).format('YYYY-MM-DD') + " - " + moment(pm.end_date).format('YYYY-MM-DD') + ")";
                }
            }
        }
        return label;
    }



    /*const columns = [
        { name: 'name', defaultFlex: 1, header: i18next.t('ManageResourceView.name') },
        { name: 'description', defaultFlex: 1, header: i18next.t('ManageResourceView.description') },
        {
            name: 'resource_type_id', defaultFlex: 1, header: i18next.t('ManageResourceView.resourceType'),
            render: ({ value }: any) => resourceTypes.find(item => item.id === value)?.name
        },
        {
            name: 'pricing_model_ids', defaultFlex: 1, header: i18next.t('ManageResourceView.pricingModel'),
            render: ({ data }: { data: Resource }) => {

                let label = "";
                for (let pricing_model of data.pricing_model_ids) {
                    let pm = pricingModels.find(item => item.id === pricing_model);
                    if (pm) {
                        if (label.length)
                            label += ", ";
                        label += pm.name + " (" + moment(pm.start_date).format('YYYY-MM-DD') + "-" + moment(pm.end_date).format('YYYY-MM-DD') + ")";
                    }
                }
                return label;
            }
        },
        { name: 'active', header: i18next.t('ManageResourceView.active'), defaultWidth: 100 }
    ];*/

    const getTableItemFromId = (id: string) => {
        if (id) {
            const resourceRowFound = resourceRows.find((resourceRow) => resourceRow.id === id)
            if (resourceRowFound)
                return resourceRowFound;
        }
        return null;
    }

    const handleSelectionChange = useCallback((event: SelectionChangedEvent<Resource>) => {
        const resources: Resource[] = event.api.getSelectedRows();
        setSelectedResource(resources.length ? resources[0] : null);
    }, []);

    const handleDoubleClicked = useCallback((event: RowDoubleClickedEvent<Resource>) => {
        if (event.data) {
            setEditResource(event.data);
            setOpenResourceEditor(true);
        }
    }, [])

    return (
        <Box style={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column' }}>
            <Header title={i18next.t("ManageResourceView.title")} >
                <Button sx={{ ml: 1, mr: 1 }} variant='contained' color='primary' onClick={handleAdd}><Trans i18nKey='buttons.add' /></Button>
            </Header>
            <Box sx={{ px: 2, pt: 2, pb: 1, width: '100%' }}>
                <Paper sx={{ p: 1, width: '100%' }} elevation={3}>
                    <Grid container spacing={1}>
                        <Grid item xs={4}>
                            <TextField id="name" fullWidth label={i18next.t('ManageResourceView.name')} size='small'
                                value={filter.name} onChange={handleChange} variant="filled" onKeyDown={handleKeyPress} />
                        </Grid>
                        <Grid item xs={4}>
                            <TextField variant="filled" name="resource_type_id" value={filter.resource_type_id} label={i18next.t('ManageResourceView.resourceType')} onChange={handleChange}
                                select fullWidth size='small'>
                                <MenuItem key={"all"} value=''>{i18next.t('ObjectType.all')}</MenuItem>
                                {resourceTypes.map(item => { return <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem> })}
                            </TextField>
                        </Grid>
                        <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <Button variant='contained' onClick={handleSearch}><Trans i18nKey='buttons.search' /></Button>
                            <Button style={{ marginLeft: '8px' }} variant='outlined' onClick={handleReset}><Trans i18nKey='buttons.reset' /></Button>
                        </Grid>
                    </Grid>
                </Paper>
            </Box>
            <Box className="ag-theme-quartz" sx={{ flexGrow: 1, px: 2, pb: 1 }}>
                <AgGridReact
                    rowData={resourceRows}
                    columnDefs={colDefs}
                    rowSelection={{
                        mode: 'singleRow',
                        checkboxes: false,
                        enableClickSelection: true,
                    }}
                    onSelectionChanged={handleSelectionChange}
                    onRowDoubleClicked={handleDoubleClicked}
                />
            </Box>
            <Box sx={{ display: 'flex', pb: 1, justifyContent: 'flex-end' }}>
                <Button disabled={selectedResource === null} sx={{ ml: 2 }} variant='contained' onClick={handleAssign}><Trans i18nKey='buttons.assignSellingModel' /></Button>
                <Box style={{ flexGrow: 1 }} />
                <Button disabled={selectedResource === null} sx={{ mr: 1 }} variant='contained' onClick={handleDelete}><Trans i18nKey='buttons.delete' /></Button>
                <Button disabled={selectedResource === null} sx={{ mr: 2 }} variant='contained' onClick={handleEdit}><Trans i18nKey='buttons.edit' /></Button>
            </Box>
            <ResourceEditorModal open={openResourceEditor} resourceTypes={resourceTypes} pricingModels={pricingModels} editResource={editResource}
                onAbort={() => { setOpenResourceEditor(false); }} onSave={() => { setOpenResourceEditor(false); handleSearch(); }} />
        </Box >
    )
}

export default ManageResourceView

