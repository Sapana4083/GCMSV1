// @ts-nocheck
        $(document).ready(function () {

            $('.menu-check').on('change', function () {

                let isChecked = $(this).prop('checked');

                // ===== ROOT (Master) =====
                if ($(this).closest('.card-header').length) {

                    $(this)
                        .closest('.card')
                        .find('.card-body .menu-check')
                        .prop('checked', isChecked);

                    return;
                }

                // ===== CHILD (Comman Master / User Master) =====
                let section = $(this).closest('.ms-4');

                if (section.length && section.children('.form-check').find('.menu-check')[0] === this) {

                    section.find('.ms-5 .menu-check').prop('checked', isChecked);
                }

                // ===== UPDATE CHILD PARENT =====
                $('.ms-4').each(function () {

                    let parent = $(this).children('.form-check').find('.menu-check');

                    let children = $(this).find('.ms-5 .menu-check');

                    parent.prop('checked', children.filter(':checked').length > 0);
                });

                // ===== UPDATE ROOT (Master) =====
                $('.card').each(function () {

                    let root = $(this).find('.card-header .menu-check');

                    let allChildren = $(this).find('.card-body .menu-check');

                    root.prop('checked', allChildren.filter(':checked').length > 0);
                });
            });

        });
    