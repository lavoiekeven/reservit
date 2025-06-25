import { Box, Button, Grid, Paper, TextField, useTheme } from '@mui/material';
import React, { useCallback } from 'react';

import i18next from 'i18next';
import { useEffect, useState } from 'react';
import { Trans } from 'react-i18next';
import request from '../../../../helpers/myAxios';
import Header from '../../../Header';
import { useNotify } from '../../../Notify/NotifyProvider';


import { useConfirm } from '../../../modals/ConfirmModal';


import { AllCommunityModule, ColDef, ModuleRegistry, RowDoubleClickedEvent, SelectionChangedEvent } from 'ag-grid-community';
import { AgGridReact } from 'ag-grid-react'; // React Data Grid Component
import { Notification } from '../../../../types/Notification';
import NotificationEditorModal from './NotificationEditorModal';
ModuleRegistry.registerModules([AllCommunityModule]);

var doit: any;

interface NotificationsViewProps {
}

function NotificationsView(props: NotificationsViewProps) {
    const theme = useTheme();
    const notify = useNotify();
    const confirm = useConfirm();

    const initialFilter: any = { name: '', objectType: '' }
    const [filter, setFilter] = useState<any>(initialFilter);
    const [notificationRows, setNotificationRows] = useState<Notification[]>([]);
    const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);

    const [editNotification, setEditNotification] = useState<Notification | null>(null);
    const [openNotificationEditor, setOpenNotificationEditor] = useState(false);

    const [colDefs, setColDefs] = useState<ColDef<Notification, any>[]>([]);

    const handleSearch = () => {

        let params = { ...filter };

        for (const key of Object.keys(params)) {
            if (!params[key])
                delete params[key];
        }

        request().get('/api/notification', { params: params }).then((res) => {
            setNotificationRows(res.data);
        }).catch((err) => {
            setNotificationRows([]);
        });
    }

    const forceRender = () => {
        setNotificationRows([...notificationRows]);
    }

    useEffect(() => {

        setColDefs([
            { headerName: i18next.t('NotificationEditor.type'), valueGetter: p => p.data?.type, flex: 1 },
            { headerName: i18next.t('NotificationEditor.resourceType'), valueGetter: p => p.data?.resource_type_id, flex: 1 }
        ]);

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
        setNotificationRows([]);
        setSelectedNotification(null);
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
        setEditNotification(null);
        setOpenNotificationEditor(true);
    }

    const handleDelete = () => {
        if (selectedNotification) {
            confirm({
                description: i18next.t('NotificationEditor.msgConfirmDelete'),
                confirmationText: i18next.t('Buttons.yes'),
                cancellationText: i18next.t('Buttons.no')
            }).then(() => {
                request().delete('/api/pricingmodel/' + selectedNotification.id).then((res) => {
                    handleSearch();
                    notify.success(i18next.t('NotificationEditor.msgNotificationDeleted'));
                }).catch((err) => {
                    notify.error(i18next.t('NotificationEditor.msgNoNotificationFound'));
                });
            })
        }
    }

    const handleEdit = () => {
        if (selectedNotification) {
            setEditNotification(selectedNotification);
            setOpenNotificationEditor(true);
        }
    }

    const handleSelectionChange = useCallback((event: SelectionChangedEvent<Notification>) => {
        const notifications: Notification[] = event.api.getSelectedRows();
        setSelectedNotification(notifications.length ? notifications[0] : null);
    }, [])

    const handleDoubleClicked = useCallback((event: RowDoubleClickedEvent<Notification>) => {
        if (event.data) {
            setEditNotification(event.data);
            setOpenNotificationEditor(true);
        }
    }, [])

    return (
        <Box style={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column' }}>
            <Header title={i18next.t("NotificationEditor.title")} >
                <Button sx={{ ml: 2, mr: 2 }} variant='contained' color='primary' onClick={handleAdd}><Trans i18nKey='Buttons.add' /></Button>
            </Header>
            <Box sx={{ px: 2, pt: 2, pb: 1, width: '100%' }}>
                <Paper sx={{ p: 1, width: '100%' }} elevation={3}>
                    <Grid container spacing={1}>
                        <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <Button variant='contained' onClick={handleSearch}><Trans i18nKey='Buttons.search' /></Button>
                        </Grid>
                    </Grid>
                </Paper>
            </Box>
            <Box className="ag-theme-quartz" sx={{ flexGrow: 1, px: 2, pb: 1 }}>
                <AgGridReact
                    rowData={notificationRows}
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
                <Box style={{ flexGrow: 1 }} />
                <Button disabled={selectedNotification === null} sx={{ mr: 1 }} variant='contained' onClick={handleDelete}><Trans i18nKey='Buttons.delete' /></Button>
                <Button disabled={selectedNotification === null} sx={{ mr: 2 }} variant='contained' onClick={handleEdit}><Trans i18nKey='Buttons.edit' /></Button>
            </Box>
            <NotificationEditorModal open={openNotificationEditor} editNotification={editNotification} onAbort={() => { setOpenNotificationEditor(false); }} onSave={() => { setOpenNotificationEditor(false); handleSearch(); }} />
        </Box >
    )
}

export default NotificationsView

