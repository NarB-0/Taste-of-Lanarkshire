import { useState } from 'react';
import { StyleSheet } from 'react-native';

const dark_colors = {
    background_default  : '#252525',
    background_alternate: '#191919',
    foreground_default  : '#fff',
    background_button   : '#1A1717',
    foreground_button   : '#fff',
    background_danger   : '#FF3B30',
    title               : '#fff',
    subtitle            : '#aaa',
    background_input    : '#333',
    border_input        : '#444',
    link                : '#39f',
    background_header   : '#111',
    background_tab_bar  : '#111',
    foreground_tab_bar  : '#77aaff',
    highlight           : '#414141ff',
}

const light_colors = {
    background_default  : '#fff',
    background_alternate: '#ccc',
    foreground_default  : '#000',
    background_button   : '#ccc',
    foreground_button   : '#333',
    background_danger   : '#cc2210',
    title               : '#000',
    subtitle            : '#333',
    background_input    : '#eee',
    border_input        : '#999',
    link                : '#33f',
    background_header   : '#e1e1e1',
    background_tab_bar  : '#e1e1e1',
    foreground_tab_bar  : '#0055ff',
    highlight           : '#a2a2a2',
}

function styleCreator(colors: any) {
    return StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: colors.background_default,
        },
        alternate: {
            flex: 1,
            backgroundColor: colors.background_alternate,
        },
        card: {
            backgroundColor: colors.background_alternate,
            paddingTop: 20,
            paddingBottom: 20,
            paddingLeft: 20,
            paddingRight: 20,
            borderRadius: 20,
        },
        text: {
            color: colors.foreground_default,
            fontSize: 14,
        },
        contrast: {
            color: colors.foreground_default,
        },
        background: {
            backgroundColor: colors.background_default,
        },
        boldText: {
            color: colors.foreground_default,
            fontWeight: 'bold',
            fontSize: 14,
        },
        button: {
            backgroundColor: colors.background_button,
            fontSize: 20,
            textDecorationLine: 'underline',
            color: colors.foreground_button,
        },
        contrast: {
            color: colors.foreground_default,
        },
        background: {
            backgroundColor: colors.background_default,
        },
        danger: {
            backgroundColor: colors.background_danger,
            color: colors.foreground_default,
        },
        scrollContent: {
            flexGrow: 1,
        },
        content: {
            flex: 1,
            alignItems: 'center',
            padding: 20,
        },
        title: {
            fontSize: 32,
            fontWeight: 'bold',
            color: colors.title,
            marginBottom: 8,
            textAlign: 'center',
        },
        subtitle: {
            fontSize: 20,
            color: colors.subtitle,
            marginBottom: 40,
            textAlign: 'center',
        },
        sectionTitle: {
            fontSize: 20,
            color: colors.subtitle,
            marginTop: -4, /* This is because the font size makes it appear lower, so it needs to be lifted slightly */
            marginBottom: 8,
            textAlign: 'left',
        },
        form: {
            width: '100%',
        },
        inputContainer: {
            marginBottom: 20,
        },
        label: {
            fontSize: 14,
            color: colors.foreground_default,
            marginBottom: 8,
            fontWeight: '500',
        },
        labelBold: {
            fontSize: 16,
            fontWeight: 'bold',
            color: colors.foreground_default,
        },

        input: {
            backgroundColor: colors.background_input,
            color: colors.foreground_default,
            borderRadius: 8,
            padding: 15,
            fontSize: 16,
            borderWidth: 1,
            borderColor: colors.border_input,
        },
        
        timeInput: { 
            paddingVertical: 6,
            paddingHorizontal: 12,
            backgroundColor: colors.background_input,
            borderRadius: 6,
            borderWidth: 1,
            borderColor: colors.border_input,
            color: colors.foreground_default,
        },

        inputbox: {
            height: 150,
            backgroundColor: colors.background_input,
            color: colors.foreground_default,
            borderRadius: 8,
            padding: 15,
            fontSize: 16,
            borderWidth: 1,
            borderColor: colors.border_input,
            textAlignVertical: 'top',
             
        },

        button: {
            backgroundColor: colors.background_button,
            borderRadius: 8,
            padding: 16,
            alignItems: 'center',
            marginTop: 10,
            pressed: colors.highlight,
        },
        buttonDisabled: {
            opacity: 0.6,
        },
        buttonText: {
            color: colors.foreground_button,
            fontSize: 16,
            fontWeight: 'bold',
        },
        linkContainer: {
            flexDirection: 'row',
            justifyContent: 'center',
            marginTop: 20,
        },
        link: {
            color: colors.link,
            fontSize: 14,
            fontWeight: '600',
        },
        tabBarStyle: {
            backgroundColor: colors.background_header,
            borderTopWidth: 0,
            paddingTop:10,
        },
        headerStyle: {
            backgroundColor: colors.background_tab_bar,
        },
        error:{
            color: "red",
            fontSize: 14,
            margin: 5,
        },
        chunks: {
            paddingVertical: 8,
            paddingHorizontal: 12,
            borderRadius: 8,
            borderWidth: 1,
            marginRight: 8,
            marginBottom: 8,

        },

        suggestions: {
            backgroundColor: "#fff",
            borderWidth: 1,
            borderColor: "#ccc",
            borderRadius: 8,
            marginTop: 4,
        },

        addButton: {
            width: 60,
            marginLeft: 8,
            paddingHorizontal: 16,
            justifyContent: 'center',
            borderRadius: 8,
            borderWidth: 1,
            backgroundColor: colors.background_button,
            borderColor: '#ccc',
        },

        priceInput: {
            flex: 1,
            marginHorizontal: 4,
            paddingVertical: 12,
            borderRadius: 8,
            borderWidth: 2,
            alignItems: 'center',
            justifyContent: 'center'
        },
        pictureInput: {
            borderWidth: 1,
            borderColor: '#ccc',
            height: 150,
            justifyContent: 'center',
            alignItems: 'center',
            borderRadius: 8,

        }
    });
}

const style_light = styleCreator(light_colors);

const style_dark = styleCreator(dark_colors);

export function getStyle(colorScheme: string) {
    return colorScheme === "dark" ? style_dark : style_light;
};

export function getColors(colorScheme: string) {
    return colorScheme === "dark" ? dark_colors : light_colors;
};

export function getHeaderTintColor(colorScheme: string) {
    return colorScheme === "dark" ? dark_colors.foreground_tab_bar : light_colors.foreground_tab_bar;
}
