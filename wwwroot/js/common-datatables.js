(function (window, document, $) {
    'use strict';

    if (!$ || !$.fn.dataTable || !$.fn.dataTable.Buttons) {
        console.error('DataTables and its Buttons extension must be loaded before common-datatables.js.');
        return;
    }

    $.extend(true, $.fn.dataTable.defaults, {
        paging: true,
        pageLength: 10,
        lengthChange: true,
        lengthMenu: [[10, 25, 50, 100], [10, 25, 50, 100]]
    });

    var viewLabels = {
        auto: 'Auto view',
        cards: 'View cards',
        table: 'View table'
    };

    function renderCardView(table, $wrapper) {
        var $cardList = $wrapper.children('.gcms-dt-card-list').first();
        if (!$cardList.length) {
            $cardList = $('<div class="gcms-dt-card-list"></div>');

            var $toolbarAnchor = $wrapper.children('.dataTables_filter').first();
            if (!$toolbarAnchor.length) {
                $toolbarAnchor = $wrapper.children('.gcms-dt-buttons').first();
            }
            if (!$toolbarAnchor.length) {
                $toolbarAnchor = $wrapper.children('.dataTables_length').first();
            }

            if ($toolbarAnchor.length) {
                $cardList.insertAfter($toolbarAnchor);
            } else {
                var $tableRegion = $wrapper.children('.dataTables_scroll').first();
                if (!$tableRegion.length) {
                    $tableRegion = $(table.table().node()).filter('table');
                }

                if ($tableRegion.length) {
                    $cardList.insertBefore($tableRegion);
                } else {
                    $cardList.appendTo($wrapper);
                }
            }
        }

        $cardList.empty();

        var columns = table.columns().indexes().toArray().map(function (index) {
            var column = table.column(index);
            return {
                visible: column.visible(),
                title: $.trim($(column.header()).text()) || 'Column ' + (index + 1)
            };
        });

        var emptyMessage = '';
        table.rows({ page: 'current' }).nodes().toArray().forEach(function (row) {
            if (row.classList.contains('child')) return;

            var cells = $(row).children('td, th').toArray();
            if (cells.length === 1 && cells[0].classList.contains('dataTables_empty')) {
                emptyMessage = $.trim(cells[0].textContent);
                return;
            }
            if (!cells.length) return;

            var card = document.createElement('article');
            card.className = 'gcms-dt-card';

            columns.forEach(function (column, index) {
                if (!column.visible || !cells[index]) return;

                var field = document.createElement('div');
                field.className = 'gcms-dt-card-field';

                var label = document.createElement('div');
                label.className = 'gcms-dt-card-label';
                label.textContent = column.title;

                var value = document.createElement('div');
                value.className = 'gcms-dt-card-value';

                Array.prototype.forEach.call(cells[index].childNodes, function (node) {
                    var clone = node.cloneNode(true);
                    if (clone.nodeType === Node.ELEMENT_NODE) {
                        clone.removeAttribute('id');
                        $(clone).find('[id]').removeAttr('id');
                    }
                    value.appendChild(clone);
                });

                if (!value.childNodes.length) value.textContent = '-';

                field.appendChild(label);
                field.appendChild(value);
                card.appendChild(field);
            });

            if (card.childNodes.length) $cardList[0].appendChild(card);
        });

        if (!$cardList.children().length && emptyMessage) {
            $('<div class="gcms-dt-empty"></div>')
                .text(emptyMessage)
                .appendTo($cardList);
        }
    }

    function updateViewMenu(mode) {
        $('.gcms-dt-view-option').each(function () {
            var optionMode = this.classList.contains('gcms-dt-view-auto')
                ? 'auto'
                : this.classList.contains('gcms-dt-view-cards')
                    ? 'cards'
                    : 'table';

            $(this).text((optionMode === mode ? '\u2713 ' : '') + viewLabels[optionMode]);
        });
    }

    function setViewMode(table, $wrapper, settings, mode) {
        settings._gcmsViewMode = mode;
        var useCards = mode === 'cards' ||
            (mode === 'auto' && window.matchMedia('(max-width: 767px)').matches);

        $wrapper.toggleClass('gcms-dt-card-mode', useCards);
        if (useCards) renderCardView(table, $wrapper);
        updateViewMenu(mode);
    }

    function createViewButtons(table, $wrapper, settings) {
        return [
            {
                text: '\u2713 Auto view',
                className: 'gcms-dt-view-option gcms-dt-view-auto',
                action: function () {
                    setViewMode(table, $wrapper, settings, 'auto');
                }
            },
            {
                text: 'View cards',
                className: 'gcms-dt-view-option gcms-dt-view-cards',
                action: function () {
                    setViewMode(table, $wrapper, settings, 'cards');
                }
            },
            {
                text: 'View table',
                className: 'gcms-dt-view-option gcms-dt-view-table',
                action: function () {
                    setViewMode(table, $wrapper, settings, 'table');
                }
            }
        ];
    }

    function bindViewMode(table, $wrapper, settings) {
        $wrapper.on('click.gcmsDataTables', '.gcms-dt-view-menu', function () {
            window.setTimeout(function () {
                updateViewMenu(settings._gcmsViewMode || 'auto');
            }, 0);
        });

        table.on('draw.dt', function () {
            if ($wrapper.hasClass('gcms-dt-card-mode')) {
                renderCardView(table, $wrapper);
            }
        });

        var resizeTimer;
        window.addEventListener('resize', function () {
            if (settings._gcmsViewMode !== 'auto') return;
            window.clearTimeout(resizeTimer);
            resizeTimer = window.setTimeout(function () {
                setViewMode(table, $wrapper, settings, 'auto');
            }, 120);
        });

        setViewMode(table, $wrapper, settings, 'auto');
    }

    function addCommonButtons(settings) {
        if (!settings || settings._gcmsCommonButtonsAdded) return;
        settings._gcmsCommonButtonsAdded = true;

        var table = new $.fn.dataTable.Api(settings);
        var $wrapper = $(table.table().container());
        var buttons = new $.fn.dataTable.Buttons(table, {
            buttons: [
                {
                    extend: 'collection',
                    text: 'Export',
                    autoClose: true,
                    buttons: [
                        { extend: 'copyHtml5', text: 'Copy', exportOptions: { columns: ':visible' } },
                        { extend: 'excelHtml5', text: 'Excel', exportOptions: { columns: ':visible' } },
                        { extend: 'csvHtml5', text: 'CSV', exportOptions: { columns: ':visible' } },
                        { extend: 'pdfHtml5', text: 'PDF', exportOptions: { columns: ':visible' } },
                        { extend: 'print', text: 'Print', exportOptions: { columns: ':visible' } }
                    ]
                },
                {
                    extend: 'collection',
                    text: 'View',
                    className: 'gcms-dt-view-menu',
                    autoClose: true,
                    buttons: createViewButtons(table, $wrapper, settings)
                }
            ]
        });

        var $container = $(buttons.container()).addClass('gcms-dt-buttons');

        $wrapper.find('.dt-buttons').not($container).addClass('gcms-dt-legacy-buttons');

        var $lengthControl = $wrapper.find('.dataTables_length').first();
        if ($lengthControl.length) {
            $container.insertAfter($lengthControl);
        } else {
            var $searchControl = $wrapper.find('.dataTables_filter').first();
            if ($searchControl.length) {
                $container.insertBefore($searchControl);
            } else {
                $container.prependTo($wrapper);
            }
        }

        bindViewMode(table, $wrapper, settings);
    }

    $(document).on('init.dt', function (event, settings) {
        addCommonButtons(settings);
    });
})(window, document, window.jQuery);
