import { Box, Button, FormControl, Grid, IconButton, InputLabel, MenuItem, Paper, Select, TextField, Tooltip, useTheme } from '@mui/material'

import React from 'react'
import Header from '../../Header';
import i18next from 'i18next';
import { Trans } from 'react-i18next';
import { useState } from 'react';
import { useNotify } from '../../Notify/NotifyProvider'
import request from '../../../helpers/myAxios'
import { useEffect, useRef } from 'react';
import SellingModelEditorModal from './SellingModelEditorModal';

import StyledReactDataGrid, { handleExportToCsv } from '../../tables/StyledReactDataGrid'
import { useCallback } from 'react';
import { TypeComputedProps, TypeOnSelectionChangeArg } from '@inovua/reactdatagrid-community/types/TypeDataGridProps';
import { MutableRefObject } from 'react';
import { SaveAlt } from '@mui/icons-material';
import { useConfirm } from '../../modals/ConfirmModal';
import { makeStyles } from '../../hooks/makeStyles';
import { IResourceType } from '../../../data/IResource';
import { ISellingModel } from '../../../data/ISellingModel';
import moment from 'moment';

var doit: any;

const useStyles = makeStyles()({
    headerButtons: {
        marginLeft: '4px',
        marginRight: '4px'
    },
});

interface ManageResourceTypesViewProps {
}

function SellingModelView(props: ManageResourceTypesViewProps) {
    const { classes } = useStyles();
    const theme = useTheme();
    const notify = useNotify();
    const confirm = useConfirm();
    const parentRef = useRef<HTMLDivElement>(null);

    const initialFilter: any = { name: '', objectType: '' }
    const [gridRef, setGridRef] = useState<MutableRefObject<TypeComputedProps> | null>(null);
    const [filter, setFilter] = useState<any>(initialFilter);
    const [sellingModelRows, setSellingModelRows] = useState<ISellingModel[]>([]);
    const [selectedSellingModel, setSelectedSellingModel] = useState<ISellingModel | null>(null);

    const [editSellingModel, setEditSellingModel] = useState<ISellingModel | null>(null);
    const [openSellingModelEditor, setOpenSellingModelEditor] = useState(false);

    const [resourceTypes, setResourceTypes] = useState<IResourceType[]>([]);

    const handleSearch = () => {

        let params = { ...filter };

        for (const key of Object.keys(params)) {
            if (!params[key])
                delete params[key];
        }

        request().get('/sellingmodel', { params: params }).then((res) => {
            setSellingModelRows(res.data);
        }).catch((err) => {
            setSellingModelRows([]);
        });
    }

    const forceRender = () => {
        setSellingModelRows([...sellingModelRows]);
    }

    //Force recalculate table size on first render
    useEffect(() => {
        forceRender();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [parentRef]);

    useEffect(() => {
        request().get('/resourcetype', { params: {} }).then((res) => {
            setResourceTypes(res.data);
        }).catch((err) => {
            setResourceTypes([]);
        });

        handleSearch();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    //Force redraw on browser size change
    window.onresize = function () {
        clearTimeout(doit);
        doit = setTimeout(() => { forceRender(); }, 100);
    };

    const handleReset = () => {
        setFilter(initialFilter);
        setSellingModelRows([]);
        setSelectedSellingModel(null);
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
        setEditSellingModel(null);
        setOpenSellingModelEditor(true);
    }

    const handleDelete = () => {
        if (selectedSellingModel) {
            confirm({
                description: i18next.t('SellingModelView.msgConfirmDelete'),
                confirmationText: i18next.t('buttons.yes'),
                cancellationText: i18next.t('buttons.no')
            }).then(() => {
                request().delete('/resourcetype/' + selectedSellingModel._id).then((res) => {
                    handleSearch();
                    notify.success(i18next.t('SellingModelView.msgResourceDeleted'));
                }).catch((err) => {
                    notify.error(i18next.t('SellingModelView.msgNoResourceFound'));
                });
            })
        }
    }

    const handleEdit = () => {
        if (selectedSellingModel) {
            setEditSellingModel(selectedSellingModel);
            setOpenSellingModelEditor(true);
        }
    }

    let parentHeight = 500;
    if (parentRef && parentRef.current && parentRef.current.offsetHeight)
        parentHeight = parentRef.current.offsetHeight;

    const columns = [
        { name: 'name', defaultFlex: 1, header: i18next.t('SellingModelView.name') },
        { name: 'description', defaultFlex: 1, header: i18next.t('SellingModelView.description') },
        {
            name: 'activeDates', defaultFlex: 1, header: i18next.t('SellingModelView.activeDates'),
            render: ({ data }: any) => {
                return moment(data.startDate).format('YYYY-MM-DD') + ' ' + i18next.t('SellingModelView.to') + ' ' +
                    moment(data.endDate).format('YYYY-MM-DD');
            }
        }
    ];

    const handleSelectionChange = useCallback(({ data, selected }: TypeOnSelectionChangeArg) => {
        if (Array.isArray(data))
            setSelectedSellingModel(data.length ? data[0] : null);
        else
            setSelectedSellingModel(data as any);
    }, [])

    const onDoubleRowClick = useCallback((rowProps, event) => {
        if (rowProps.data) {
            setEditSellingModel(rowProps.data);
            setOpenSellingModelEditor(true);
        }
    }, [])

    return (
        <Box style={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column' }}>
            <Header title={i18next.t("SellingModelView.title")} >
                <Button className={classes.headerButtons} variant='contained' color='primary' onClick={handleAdd}><Trans i18nKey='buttons.add' /></Button>
            </Header>
            <Box sx={{ px: 2, pt: 2, pb: 1, width: '100%' }}>
                <Paper sx={{ p: 1, width: '100%' }} elevation={3}>
                    <Grid container spacing={1}>
                        <Grid item xs={4}>
                            <TextField id="name" fullWidth label={i18next.t('SellingModelView.name')} size='small'
                                value={filter.name} onChange={handleChange} variant="filled" onKeyDown={handleKeyPress} />
                        </Grid>
                        <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <Button variant='contained' onClick={handleSearch}><Trans i18nKey='buttons.search' /></Button>
                            <Button style={{ marginLeft: '8px' }} variant='outlined' onClick={handleReset}><Trans i18nKey='buttons.reset' /></Button>
                        </Grid>
                    </Grid>
                </Paper>
            </Box>
            <Box sx={{ flexGrow: 1, width: '100%', height: '100%', px: 2 }} ref={parentRef}>
                <StyledReactDataGrid
                    handle={setGridRef}
                    idProperty="_id"
                    columns={columns}
                    style={{ height: parentHeight - 5 }}
                    dataSource={sellingModelRows}
                    enableSelection
                    onSelectionChange={handleSelectionChange}
                    onDoubleRowClick={onDoubleRowClick}
                    selected={selectedSellingModel}
                />
            </Box>
            <Box sx={{ display: 'flex', pb: 1, justifyContent: 'flex-end' }}>
                <Box style={{ flexGrow: 1 }} />
                <Button disabled={selectedSellingModel === null} sx={{ mr: 1 }} variant='contained' onClick={handleDelete}><Trans i18nKey='buttons.delete' /></Button>
                <Button disabled={selectedSellingModel === null} sx={{ mr: 2 }} variant='contained' onClick={handleEdit}><Trans i18nKey='buttons.edit' /></Button>
            </Box>
            <SellingModelEditorModal open={openSellingModelEditor} resourceTypes={resourceTypes} editSellingModel={editSellingModel} onAbort={() => { setOpenSellingModelEditor(false); }} onSave={() => { setOpenSellingModelEditor(false); handleSearch(); }} />
        </Box >
    )
}

export default SellingModelView

