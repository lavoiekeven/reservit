import { Box, Grid, Typography } from "@mui/material";
import React from "react";
import { getThemeType } from '../helpers/session'
import { makeStyles } from "./hooks/makeStyles";
import { useTheme } from "@mui/material/styles";

const useStyle = makeStyles()(theme => ({
    wrapper: {
        backgroundColor: getThemeType() === "dark" ? "#252525" : theme.palette.primary.dark,
        borderBottom: '1px solid gray',
    },
    header: {
        padding: theme.spacing(1),
        color: "#EEE",
    },
    actions: {
        padding: '8px',
        alignItems: 'center',
        justifyContent: 'flex-end'
    }
}));

interface HeaderProps {
    title: string,
    children?: React.ReactNode,
    className?: string,
}

export default function Header(props: HeaderProps) {
    const { classes } = useStyle();
    const theme = useTheme();
    return (
        <Box sx={{ bgcolor: '#2F3D4C', height: '55px', display: 'flex', flexDirection: 'row' }}>
            <Typography className={classes.header} variant='h4'>{props.title}</Typography>
            <Box sx={{ flex: 1 }} />
            <Box className={classes.actions}>
                {props.children}
            </Box>
        </Box>
    );
}