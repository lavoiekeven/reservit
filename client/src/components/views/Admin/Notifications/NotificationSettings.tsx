import React, { useEffect, useState } from "react";
import {
    Card,
    CardHeader,
    CardContent,
    Checkbox,
    FormControlLabel,
    TextField,
    Tabs,
    Tab,
    Stack,
    Box,
    Divider,
    Typography,
    Button,
    Switch
} from "@mui/material";
import i18next from "i18next";
import Header from "../../../Header";
import { Notification, NotificationType } from "../../../../types/Notification";
import { TextFields } from "@mui/icons-material";
import NotificationEditorModal from "./NotificationEditorModal";
import { Trans } from "react-i18next";
import request from '../../../../helpers/myAxios';
import { useNotify } from "../../../Notify/NotifyProvider";

export const NOTIFICATION_TYPES: NotificationType[] = [
    "confirmation",
    "reminder",
    "cancellation",
    "internal_daily_new_reservations",
    "internal_last_minute_reservation"
];


interface NotificationCardProps {
    notification: Notification;
    onChange: (n: Notification) => void;
    onSelect: (n: Notification) => void;
}

const NotificationCard = ({
    notification,
    onChange,
    onSelect
}: NotificationCardProps) => {
    const disabled = !notification.enabled;

    const handleReset = (): void => {
        request().get('/api/notification/template').then((res) => {
            const templates: Notification[] = res.data;
            const template = templates.find(t => t.type === notification.type);
            if (template) {
                onChange({ ...template });
            }
        }).catch((err) => { });
    }

    return (
        <Card variant="outlined">
            <CardHeader
                sx={{ backgroundColor: 'action.hover' }}
                title={i18next.t(`NotificationEditor.notification.${notification.type}.label`)}
                action={
                    <FormControlLabel
                        control={
                            <Switch
                                checked={notification.enabled}
                                onChange={(e) =>
                                    onChange({ ...notification, enabled: e.target.checked })
                                }
                            />
                        }
                        label={i18next.t(`NotificationEditor.enabled`)}
                    />
                }
            />

            <Typography variant="subtitle1" sx={{ ml: 2, backgroundColor: 'action.hover' }}>
                {i18next.t(`NotificationEditor.notification.${notification.type}.description`)}
            </Typography>

            <Divider />

            <CardContent>

                <Stack spacing={2}>
                    <TextField
                        label={i18next.t("NotificationEditor.subject")}
                        fullWidth
                        disabled={disabled}
                        value={notification.subject}
                        onChange={(e) =>
                            onChange({
                                ...notification,
                                subject: e.target.value,
                            })
                        }
                    />
                    <TextField
                        label={i18next.t("NotificationEditor.cc_email")}
                        disabled={disabled}
                        value={notification.cc_emails.join(", ")}
                        onChange={(e) =>
                            onChange({ ...notification, cc_emails: e.target.value.split(",").map(email => email.trim()) })
                        }
                    />

                    {notification.type === "reminder" &&
                        <TextField
                            label={i18next.t("NotificationEditor.reminder_delay_days")}
                            disabled={disabled}
                            type="number"
                            value={notification.reminder_delay_days ?? ""}
                            onChange={(e) =>
                                onChange({ ...notification, reminder_delay_days: parseInt(e.target.value) })
                            }
                        />
                    }

                    {notification.type !== "confirmation" && notification.type !== "cancellation" && notification.type !== "reminder" &&

                        <TextField
                            label={i18next.t("NotificationEditor.to_email")}
                            disabled={disabled}
                            value={notification.to_emails.join(", ")}
                            onChange={(e) =>
                                onChange({ ...notification, to_emails: e.target.value.split(",").map(email => email.trim()) })
                            }
                        />
                    }

                    <Box sx={{ display: 'flex', flexDirection: 'row', mt: 2 }}>
                        <Button disabled={disabled} variant="contained" onClick={() => onSelect(notification)} sx={{ maxWidth: "300px" }} >
                            {i18next.t("NotificationEditor.editContent")}
                        </Button>
                        <div style={{ flexGrow: 1 }} />
                        <Button disabled={disabled} variant="contained" onClick={() => handleReset()} sx={{ maxWidth: "300px" }} >
                            {i18next.t("Buttons.reset")}
                        </Button>
                    </Box>
                </Stack>
            </CardContent>
        </Card>
    );
}

const createEmptyNotification = (
    type: NotificationType
): Notification => ({
    type,
    enabled: false,
    subject: "",
    content_html: "",
    cc_emails: [],
    to_emails: []
});

export default function NotificationSettings() {
    const [notifications, setNotifications] = useState<Notification[]>(
        NOTIFICATION_TYPES.map(type => createEmptyNotification(type as NotificationType))
    );

    const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);
    const [hasChanges, setHasChanges] = useState<boolean>(false);

    const notify = useNotify();

    useEffect(() => {
        request().get('/api/notification').then((res) => {
            setNotifications(res.data);
        }).catch((err) => {
            if (err.response && err.response.status === 404)
                setNotifications([]);
            else
                notify.error(i18next.t('GateEditor.msgNoGateFound'));
        });
    }, []);

    const updateNotification = (
        index: number,
        updater: (n: Notification) => Notification
    ) => {
        setNotifications((prev) =>
            prev.map((n, i) => (i === index ? updater(n) : n))
        );
    };

    const handleSave = (): void => {

        request().post('/api/notification', notifications)
            .then((res) => {
            }).catch((err) => {
                notify.error(err);
            }).finally(() => {
                setHasChanges(false);
            });
    }

    return (
        <Box style={{ display: 'flex', height: '100%', width: '100%', flexFlow: 'column' }}>
            {/* Sticky Header */}
            <Box
                sx={{
                    position: 'sticky',
                    top: 0,
                    zIndex: 10,
                    backgroundColor: 'background.paper',
                    borderBottom: '1px solid',
                    borderColor: 'divider'
                }}
            >
                <Header title={i18next.t("NotificationEditor.title")} >
                    <Button disabled={!hasChanges} sx={{ ml: 1, mr: 1 }} variant='contained' color='primary' onClick={handleSave}><Trans i18nKey='Buttons.save' /></Button>
                </Header>
            </Box>

            {/* Scrollable content */}
            <Box
                sx={{
                    flex: 1,
                    overflowY: 'auto',
                    p: 2
                }}
            >
                <Stack spacing={3}>
                    {notifications.map((notification, index) => (
                        <NotificationCard
                            key={notification.type}
                            notification={notification}
                            onChange={(updated) => {
                                setHasChanges(true);
                                updateNotification(index, () => updated)
                            }
                            }
                            onSelect={(n) => setSelectedNotification(n)}
                        />
                    ))}
                </Stack>
            </Box>
            <NotificationEditorModal open={selectedNotification !== null} notification={selectedNotification} onAbort={() => setSelectedNotification(null)} />
        </Box>
    );
}
